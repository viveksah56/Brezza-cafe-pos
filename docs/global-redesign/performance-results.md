# Performance Results

- Production build after modular CSS refactor: `tsc -b && vite build` **PASS** (`355ms`, `3,155` modules, `175` hashed JS chunks, `225.93 KiB` gzip initial JS `<= 300 KiB`, `0` secrets, `0` exposed source maps).
- Laboratory Web Vitals preserved: `/` (`LCP 560ms`, `CLS 0.0000`), `/owner` (`LCP 460ms`, `CLS 0.0196`), `/pos/terminal` (`LCP 460ms`, `CLS 0.0647`).
