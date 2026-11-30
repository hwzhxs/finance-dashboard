const languageSelect = document.getElementById("languageSelect");
const languageKey = "finance-dashboard.language";
let dashboardLanguage = "zh-CN";
try {
  if (localStorage.getItem(languageKey) === "en") dashboardLanguage = "en";
} catch (error) {
  console.warn("Language preference could not be read.", error);
}
const uiText = (zh, en) => dashboardLanguage === "en" ? en : zh;
document.documentElement.lang = languageSelect.value = dashboardLanguage;
for (const el of document.querySelectorAll("[data-en], [data-zh]")) {
  const text = dashboardLanguage === "en" ? el.dataset.en : el.dataset.zh;
  if (text !== undefined) el.textContent = text;
}
document.title = uiText("投资看板", "Finance Dashboard");
document.querySelector(".primary-tabs").ariaLabel = uiText("主要视图", "Main views");
document.getElementById("priceChart").setAttribute("aria-label", uiText("价格曲线", "Price chart"));
document.getElementById("addStockBtn").ariaLabel = uiText("添加股票", "Add stock");
document.getElementById("addStockInput").placeholder = uiText("输入代码添加股票，如 META", "Add a ticker, e.g. META");
languageSelect.onchange = () => {
  try {
    localStorage.setItem(languageKey, languageSelect.value);
  } catch (error) {
    console.error("Language preference could not be saved.", error);
    languageSelect.value = dashboardLanguage;
    alert(uiText("无法保存语言设置。请允许本站使用本地存储。", "Allow local storage for this site to save your language."));
    return;
  }
  location.reload();
};
