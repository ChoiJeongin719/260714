const drawBtn = document.getElementById("drawBtn");
const clearBtn = document.getElementById("clearBtn");
const ballsEl = document.getElementById("balls");
const statusText = document.getElementById("statusText");
const tipText = document.getElementById("tipText");
const countText = document.getElementById("countText");
const saveText = document.getElementById("saveText");

const SUPABASE_DRAW_API = new URL("/api/lotto-draw", window.location.origin).toString();

const tips = [
  "행운은 한 번에 오지 않아도, 숫자는 한 번에 뽑힙니다.",
  "오늘은 7과 21처럼 간격이 있는 조합이 괜찮아 보이네요.",
  "고른 번호는 매번 달라지지만, 기대감은 늘 같습니다.",
  "작은 숫자와 큰 숫자를 섞으면 보기에도 더 균형감 있어요.",
  "로또는 재미로, 결과는 담담하게. 추첨은 신나게!",
];

function shuffleNumbers() {
  const numbers = Array.from({ length: 45 }, (_, index) => index + 1);

  for (let i = numbers.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
  }

  return numbers.slice(0, 6).sort((a, b) => a - b);
}

function renderBalls(numbers) {
  ballsEl.innerHTML = "";

  numbers.forEach((number, index) => {
    const ball = document.createElement("div");
    ball.className = "ball";
    ball.textContent = number;
    ball.dataset.tone = number % 5 === 0 ? "blue" : "";
    ball.style.animationDelay = `${index * 90}ms`;
    ballsEl.appendChild(ball);
  });
}

async function saveDraw(numbers, tip) {
  saveText.textContent = "Supabase에 저장 중...";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(SUPABASE_DRAW_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        numbers,
        tip,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new Error(payload?.detail || payload?.error || "Supabase 저장에 실패했습니다.");
    }

    return response.json().catch(() => ({}));
  } finally {
    clearTimeout(timeoutId);
  }
}

function drawLottery() {
  drawBtn.disabled = true;
  clearBtn.disabled = true;
  statusText.textContent = "추첨 중...";
  tipText.textContent = "공을 섞는 중입니다. 잠시만 기다려주세요.";
  saveText.textContent = "";

  const numbers = shuffleNumbers();
  const selectedTip = tips[Math.floor(Math.random() * tips.length)];

  setTimeout(() => {
    renderBalls(numbers);
    statusText.textContent = "추첨 완료";
    tipText.textContent = selectedTip;
    countText.textContent = String(numbers.length);

    saveDraw(numbers, selectedTip)
      .then(() => {
        saveText.textContent = "Supabase에 저장 완료";
      })
      .catch((error) => {
        saveText.textContent =
          error.name === "AbortError"
            ? "저장 요청이 8초 안에 끝나지 않았습니다."
            : error.message;
      })
      .finally(() => {
        drawBtn.disabled = false;
        clearBtn.disabled = false;
      });
  }, 700);
}

function clearLottery() {
  ballsEl.innerHTML = "";
  statusText.textContent = "아직 추첨 전입니다";
  tipText.textContent = "버튼을 눌러 오늘의 조합을 확인해보세요.";
  countText.textContent = "0";
  saveText.textContent = "";
}

drawBtn.addEventListener("click", drawLottery);
clearBtn.addEventListener("click", clearLottery);
