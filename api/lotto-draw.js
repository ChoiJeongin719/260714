const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseBody(body) {
  if (!body) {
    return {};
  }

  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }

  return body;
}

function validateNumbers(numbers) {
  if (!Array.isArray(numbers) || numbers.length !== 6) {
    return "numbers는 6개의 숫자 배열이어야 합니다.";
  }

  const unique = new Set();

  for (const value of numbers) {
    if (!Number.isInteger(value) || value < 1 || value > 45) {
      return "numbers는 1부터 45 사이의 정수만 포함해야 합니다.";
    }

    unique.add(value);
  }

  if (unique.size !== 6) {
    return "numbers는 중복이 없어야 합니다.";
  }

  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "POST만 허용됩니다." });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("Missing Supabase env vars");
    return sendJson(res, 500, {
      error: "Vercel 환경 변수 SUPABASE_URL과 SUPABASE_SERVICE_ROLE_KEY를 설정해주세요.",
    });
  }

  const body = parseBody(req.body);
  const validationError = validateNumbers(body.numbers);

  if (validationError) {
    console.error("Validation error:", validationError, body);
    return sendJson(res, 400, { error: validationError });
  }

  const numbers = [...body.numbers].sort((a, b) => a - b);
  const payload = {
    numbers,
    tip: typeof body.tip === "string" ? body.tip : null,
    created_at: new Date().toISOString(),
  };

  const endpoint = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/lotto_draws`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Supabase insert failed:", response.status, detail);
    return sendJson(res, 502, {
      error: "Supabase 저장에 실패했습니다.",
      detail,
    });
  }

  console.log("Saved lotto draw", numbers);
  return sendJson(res, 200, { ok: true });
};
