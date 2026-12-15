import http from "k6/http";
import { check } from "k6";

const BASE_URL = __ENV.API_BASE_URL || "http://localhost:8000/api/v1";

export const options = {
  scenarios: {
    concurrent_idempotent_settlement: {
      executor: "per-vu-iterations",
      vus: 10,
      iterations: 1,
    },
  },
  thresholds: {
    "http_req_duration": ["p(95)<500"],
  },
};

export function setup() {
  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({
      email: __ENV.TEST_EMAIL || "cashier@gmail.com",
      password: __ENV.TEST_PASSWORD || "password",
    }),
    { headers: { "Content-Type": "application/json" } },
  );
  const body = loginRes.json();
  return {
    token: body?.data?.accessToken || "",
    orderId: __ENV.TARGET_ORDER_ID || "",
    idempotencyKey: `k6-settle-${Date.now()}`,
  };
}

export default function (data) {
  if (!data.orderId) return;
  const res = http.post(
    `${BASE_URL}/pos/orders/${data.orderId}/pay`,
    JSON.stringify({
      method: "cash",
      amountPaisa: Number(__ENV.TARGET_AMOUNT_PAISA || 10000),
      idempotencyKey: data.idempotencyKey,
    }),
    {
      headers: {
        Authorization: `Bearer ${data.token}`,
        "Content-Type": "application/json",
      },
    },
  );
  check(res, {
    "idempotent status (200 or 409 already paid)": (r) =>
      r.status === 200 || r.status === 201 || r.status === 409,
  });
}
