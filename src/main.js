const photoInput = document.querySelector("#photo");
const preview = document.querySelector("#preview");
const analyzeButton = document.querySelector("#analyze");
const result = document.querySelector("#result");
const answer = document.querySelector("#answer");
let selectedFile = null;
let modelPromise = null;

const guidance = [
  { keys: ["plastic bag", "polythene", "grocery bag"], item: "비닐봉지로 추정", category: "비닐류", how: "내용물을 비우고 이물질을 제거한 뒤 가능한 한 깨끗하고 마른 상태로 배출하세요.", caution: "다른 재질이 붙어 있거나 음식물로 심하게 오염된 경우에는 일반쓰레기일 수 있어요." },
  { keys: ["water bottle", "pop bottle", "plastic bottle"], item: "플라스틱 병 또는 페트병으로 추정", category: "플라스틱류 / 페트병(재질 확인)", how: "내용물을 비우고 헹군 뒤 라벨을 제거하세요. 투명 페트병인지 유색·일반 플라스틱인지 확인해 분리하세요.", caution: "AI는 병의 실제 재질이나 투명 여부를 확정하지 못해요. 용기 표시를 확인하세요." },
  { keys: ["beer bottle", "wine bottle", "glass bottle", "jar"], item: "유리병 형태로 추정", category: "유리병류(재질 확인)", how: "내용물을 비우고 헹군 뒤 뚜껑과 라벨을 가능한 범위에서 분리하세요.", caution: "깨진 유리, 내열유리, 도자기류는 일반 유리병과 배출 방법이 다를 수 있어요." },
  { keys: ["tin can", "pop can", "soda can", "beer can", "can"], item: "금속 캔 형태로 추정", category: "금속캔류(재질 확인)", how: "내용물을 비우고 헹군 뒤 가능한 한 압착해 배출하세요.", caution: "캔이 아닌 금속 제품이나 복합재질 포장일 수 있으니 표시를 확인하세요." },
  { keys: ["carton", "milk carton", "paperboard"], item: "종이팩 또는 종이 포장재로 추정", category: "종이팩류(재질 확인)", how: "내용물을 비우고 헹군 뒤 펼쳐 말려 배출하세요. 일반 종이와 별도 수거 여부를 확인하세요.", caution: "코팅 종이·복합재질 포장재는 종이팩과 다를 수 있어요." },
  { keys: ["cardboard", "newspaper", "paper towel", "envelope", "book jacket"], item: "종이류로 추정", category: "종이류", how: "테이프와 다른 재질을 제거하고 물기에 젖지 않게 접거나 묶어 배출하세요.", caution: "기름·음식물에 오염된 종이나 코팅 종이는 재활용이 어려울 수 있어요." }
];

function getGuidance(label) {
  const normalized = label.toLowerCase();
  return guidance.find(entry => entry.keys.some(key => normalized.includes(key)));
}

function showSections(sections) {
  answer.replaceChildren();
  for (const [label, value] of sections) {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    const paragraph = document.createElement("p");
    heading.textContent = label;
    paragraph.textContent = value || "정보가 없습니다.";
    section.append(heading, paragraph);
    answer.append(section);
  }
}

photoInput.addEventListener("change", () => {
  selectedFile = photoInput.files?.[0] ?? null;
  if (!selectedFile) { preview.hidden = true; analyzeButton.disabled = true; return; }
  preview.src = URL.createObjectURL(selectedFile);
  preview.hidden = false;
  analyzeButton.disabled = false;
  result.hidden = true;
});

analyzeButton.addEventListener("click", async () => {
  if (!selectedFile) return;
  analyzeButton.disabled = true;
  analyzeButton.textContent = "무료 AI 모델을 준비하고 있어요…";
  result.hidden = false;
  answer.textContent = "첫 실행에는 모델 다운로드로 잠시 시간이 걸릴 수 있어요.";
  try {
    if (!window.mobilenet) throw new Error("AI 모델을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
    if (!modelPromise) modelPromise = window.mobilenet.load({ version: 2, alpha: 0.5 });
    const model = await modelPromise;
    analyzeButton.textContent = "사진을 분석하고 있어요…";
    const predictions = await model.classify(preview, 3);
    const best = predictions[0];
    if (!best) throw new Error("사진에서 물건을 찾지 못했어요. 더 밝고 선명하게 촬영해 주세요.");

    const match = getGuidance(best.className);
    const confidence = Math.round(best.probability * 100);
    if (match && best.probability >= 0.12) {
      showSections([
        ["AI가 찾은 모습", `${match.item} · 모델 확률 ${confidence}%`],
        ["배출 분류", match.category],
        ["배출 방법", match.how],
        ["주의할 점", match.caution]
      ]);
    } else {
      showSections([
        ["AI가 찾은 모습", `${best.className} · 모델 확률 ${confidence}%`],
        ["배출 분류", "사진만으로 분리배출 품목을 확실히 구분하지 못했어요."],
        ["다시 촬영해 주세요", "물건 하나만 화면 가운데 크게 나오도록 하고, 배경을 단순하게 하며 밝은 곳에서 다시 찍어 보세요."],
        ["참고", "현재 무료 기본 모델은 일반 사물 분류 모델이라 모든 재활용품과 재질을 정확히 알아보지는 못해요."]
      ]);
    }
  } catch (error) {
    modelPromise = null;
    answer.textContent = error.message || "분석에 실패했어요. 잠시 후 다시 시도해 주세요.";
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.textContent = "다시 분석하기";
  }
});