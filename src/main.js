const photoInput = document.querySelector("#photo");
const preview = document.querySelector("#preview");
const analyzeButton = document.querySelector("#analyze");
const result = document.querySelector("#result");
const answer = document.querySelector("#answer");
let selectedFile = null;

photoInput.addEventListener("change", () => {
  selectedFile = photoInput.files?.[0] ?? null;
  if (!selectedFile) { preview.hidden = true; analyzeButton.disabled = true; return; }
  preview.src = URL.createObjectURL(selectedFile);
  preview.hidden = false; analyzeButton.disabled = false; result.hidden = true;
});

analyzeButton.addEventListener("click", async () => {
  if (!selectedFile) return;
  analyzeButton.disabled = true; analyzeButton.textContent = "사진을 살펴보고 있어요…";
  result.hidden = false; answer.textContent = "잠시만 기다려 주세요.";
  try {
    const body = new FormData(); body.append("photo", selectedFile);
    const response = await fetch("/api/analyze", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "분석에 실패했어요.");
    answer.replaceChildren();
    for (const [label, value] of [["판별한 품목", data.item], ["배출 분류", data.category], ["배출 방법", data.how_to], ["주의할 점", data.caution]]) {
      const section = document.createElement("section");
      const heading = document.createElement("h3"); const paragraph = document.createElement("p");
      heading.textContent = label; paragraph.textContent = value || "정보가 없습니다.";
      section.append(heading, paragraph); answer.append(section);
    }
  } catch (error) { answer.textContent = error.message; }
  finally { analyzeButton.disabled = false; analyzeButton.textContent = "다시 확인하기"; }
});