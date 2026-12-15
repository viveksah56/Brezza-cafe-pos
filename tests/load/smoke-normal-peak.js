import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.API_BASE_URL || "http://localhost:8000/api/v1";
const SCENARIO = __ENV.SCENARIO || "smoke";

const stagesByScenario = {
  smoke: [{ duration: "30s", target: 5 }],
  normal: [
    { duration: "30s", target: 50 },
    { duration: "1m", target: 50 },
    { duration: "15s", target: 0 },
  ],
  peak: [
    { duration: "30s", target: 100 },
    { duration: "1m", target: 100 },
    { duration: "15s", target: 0 },
  ],
};

export const options = {
  stages: stagesByScenario[SCENARIO] || stagesByScenario.smoke,
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{endpoint:health}": ["p(95)<200"],
    "http_req_duration{endpoint:menu}": ["p(95)<200"],
    "http_req_duration{endpoint:dashboard}": ["p(95)<500"],
  },
};

export function setup() {
  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({
      email: __ENV.TEST_EMAIL || "owner@gmail.com",
      password: __ENV.TEST_PASSWORD || "password",
    }),
    { headers: { "Content-Type": "application/json" } },
  );
  check(loginRes, { "setup login 200": (r) => r.status === 200 });
  const body = loginRes.json();
  return { token: body?.data?.accessToken || "" };
}

export default function (data) {
  const headers = {
    Authorization: `Bearer ${data.token}`,
    "Content-Type": "application/json",
  };

  const health = http.get(`${BASE_URL}/health/ready`, {
    tags: { endpoint: "health" },
  });
  check(health, { "health 200": (r) => r.status === 200 });

  const menu = http.get(`${BASE_URL}/menu/items`, {
    headers,
    tags: { endpoint: "menu" },
  });
  check(menu, { "menu 200": (r) => r.status === 200 });

  const dashboard = http.get(`${BASE_URL}/dashboard`, {
    headers,
    tags: { endpoint: "dashboard" },
  });
  check(dashboard, { "dashboard 200": (r) => r.status === 200 });

  sleep(0.5);
}
