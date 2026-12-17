(() => {
  // 繁中以 HTML 原文為準，其他語系使用相同版面與原圖清單。
  const translations = {
    en: {
      heading: "Homepage product image review",
      intro: "The orange outline marks where the tool photo appears on the homepage. Switch photos below the image or use the ",
      originalsLink: "seven-image checklist",
      introEnd: " to review each reference.",
      language: "Change language",
      heroTitle: "Get ready for",
      heroAccent: "your next cut.",
      heroDescription: "Find a tool for your application and check speeds and feeds for the tool series.",
      findTool: "Find tools by application",
      cuttingData: "Check speeds and feeds",
      photoPlacement: "Homepage image area",
      photoPicker: "Choose a reference image",
      originalsHeading: "Seven original images to find",
      photoSpec: "Use a landscape image with a white, light silver-gray, or transparent background. Keep natural shadows and show the entire tool from cutting edge to shank. Prefer an original-size JPG or PNG without overlaid text, dimension lines, or a frame. A long edge of at least 1,600 px is ideal.",
      websiteReference: "Website reference",
      x060: "Look for the original single-tool studio photo on a light background under Engraving Tools in the new website’s Legend Items section.",
      thread: "Find the original internal thread machining photo from Recommended Products on the new website. A light-background studio photo of the same tool is also welcome.",
      chamfer: "Find the original gear machining photo from Recommended Products on the new website, or a light-background studio photo showing the same tool in full.",
      power: "Find the original photo of the single black BC16-16A10-100 milling cutter on the left of printed page 142 in the Nine9 catalog.",
      boring: "Find the uncropped photo of these two silver boring tools. Both tool bodies and the black quick-change collar on the longer tool should be visible.",
      drilling: "Find this white-background photo of a single drill angled from lower left to upper right. Keep the gold insert, cutting edge, and shank visible.",
      deburr: "This tool is still awaiting an image for the carousel. Find the machining photo shown on the left of the new website’s product banner, or a white-background studio photo of the same tool.",
      alt: {
        x060: "A silver shank with a gold insert seat angled from lower left to upper right",
        thread: "Two internal thread cross-sections in a black workpiece, with a cutting tool in the right-hand hole",
        chamfer: "A tool with gold inserts in the center of a silver gear",
        power: "A single black milling cutter marked BC16-16A10-100 on a light gray background",
        boring: "Two silver boring tools, with a black quick-change collar on the longer tool above and a gold insert on the shorter tool below",
        drilling: "A single silver drill against white with a gold insert at the lower-left tip",
        deburr: "A black six-flute insert beneath a silver workpiece"
      }
    },
    ja: {
      heading: "ホームページ用製品画像の確認",
      intro: "オレンジ色の枠は、ホームページに工具写真を大きく掲載する位置です。枠の下で写真を切り替えるか、",
      originalsLink: "元画像7点のリスト",
      introEnd: "から1点ずつご確認ください。",
      language: "言語を切り替える",
      heroTitle: "次の加工へ、",
      heroAccent: "準備を整える。",
      heroDescription: "加工用途に合った工具を選び、工具シリーズごとに回転数と送りを確認できます。",
      findTool: "加工用途から工具を探す",
      cuttingData: "回転数と送りを確認する",
      photoPlacement: "ホームページの画像掲載位置",
      photoPicker: "参考画像を切り替える",
      originalsHeading: "探している元画像7点",
      photoSpec: "横長の画像をご用意ください。背景は白、明るいシルバーグレー、または透明で、自然な影と刃先からシャンクまでの工具全体が見えるものを希望します。文字、寸法線、外枠のない原寸の JPG または PNG が適しています。長辺は 1,600 px 以上が理想です。",
      websiteReference: "ウェブサイトの参考画像",
      x060: "新サイトの「Legend Items」にある「Engraving Tools」の写真です。明るい背景に工具1本を配置したスタジオ写真の元画像を探しています。",
      thread: "新サイトの「Recommended Products」にある内ねじ加工の写真です。同じ写真の元画像を探しています。同じ工具を明るい背景で撮影したスタジオ写真もあると助かります。",
      chamfer: "新サイトの「Recommended Products」にある歯車加工の写真です。同じ写真の元画像、または同じ工具の全体が写った明るい背景のスタジオ写真を探しています。",
      power: "Nine9 カタログの印刷ページ142ページ左側にある写真です。黒いフライス工具 BC16-16A10-100 が1本写った写真の元画像を探しています。",
      boring: "銀色のボーリング工具2本を並べた、トリミング前の写真を探しています。両方の工具全体と、上にある長い工具の黒いクイックチェンジ用カラーが見えるものを希望します。",
      drilling: "白背景にドリル1本を左下から右上へ斜めに配置した写真を探しています。金色のインサート、刃先、シャンクが見えるものを希望します。",
      deburr: "この工具は、画像が揃い次第スライドに追加します。新サイトの製品ページにあるバナー左側の加工写真単体、または同じ工具の白背景のスタジオ写真を探しています。",
      alt: {
        x060: "金色のインサート座が付いた銀色のシャンクが左下から右上に伸びる",
        thread: "黒いワークに内ねじの断面が2つあり、右側の穴に工具が入っている",
        chamfer: "銀色の歯車の中央に金色のインサートを備えた工具がある",
        power: "明るいグレーの背景に BC16-16A10-100 の刻印がある黒いフライス工具が1本置かれている",
        boring: "銀色のボーリング工具2本。上は黒いクイックチェンジ用カラー付きの長い工具、下は金色のインサート付きの短い工具",
        drilling: "白背景に銀色のドリルが1本あり、左下の刃先に金色のインサートが見える",
        deburr: "銀色のワークの下に黒い6枚刃のインサートが見える"
      }
    }
  };

  const currentUrl = new URL(location.href);
  const requestedLanguage = currentUrl.searchParams.get("lang");
  const copy = Object.hasOwn(translations, requestedLanguage) ? translations[requestedLanguage] : undefined;
  const language = copy ? requestedLanguage : "zh-TW";
  const links = [...document.querySelectorAll(".original-list [data-image]")];
  const languageMenu = document.querySelector(".review-languages");
  const picker = document.getElementById("photo-picker");
  const image = document.getElementById("review-photo");
  const caption = document.getElementById("shown-product");
  const navigation = {
    en: ["Technical Support Portal", "Products", "Cutting Data", "NC Program", "Contact Us", "Global Website", "Navigation menu"],
    "zh-TW": ["技術支援中心", "產品", "切削資料", "NC 程式", "聯絡我們", "全球官網", "導覽選單"],
    ja: ["テクニカルサポート", "製品", "切削データ", "NCプログラム", "お問い合わせ", "グローバルサイト", "ナビゲーションメニュー"]
  };

  if (copy) {
    document.documentElement.lang = language;
    document.title = `Nine9 Support Center｜${copy.heading}`;
    languageMenu.setAttribute("aria-label", copy.language);
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = copy[node.dataset.i18n];
    });
  }

  function carryLanguage(link) {
    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    url.searchParams.set("lang", language);
    link.href = url.href;
  }

  // 公開審閱頁沿用共用頁首片段，載入後才套用自身的語系，避免依賴全站部署進度。
  const headerSlot = document.getElementById("header-placeholder");
  const headerObserver = new MutationObserver(localizeHeader);
  function localizeHeader() {
    const header = headerSlot.querySelector(".top-header");
    if (!header) return;
    headerObserver.disconnect();
    const [subtitle, products, cutting, programs, contact, globalSite, menu] = navigation[language];
    const labels = [products, cutting, programs, contact, globalSite];
    header.lang = document.documentElement.lang;
    header.querySelector(".logo-sub").textContent = subtitle;
    header.querySelector("#mobileMenuBtn").setAttribute("aria-label", menu);
    carryLanguage(header.querySelector(".logo-wrap"));
    header.querySelectorAll("#topNav a").forEach((link, index) => {
      if (labels[index]) link.textContent = labels[index];
      carryLanguage(link);
    });
  }
  headerObserver.observe(headerSlot, { childList: true });
  localizeHeader();
  document.querySelectorAll(".sample-actions a").forEach(carryLanguage);

  // 語系連結保留目前的錨點、其他參數與已選圖片，原信的無參數網址仍為繁中。
  function updateLanguageLinks() {
    languageMenu.querySelectorAll("[data-language]").forEach((link) => {
      const url = new URL(location.href);
      const code = link.dataset.language;
      url.searchParams.set("lang", code);
      if (picker.value === links[0].dataset.key) url.searchParams.delete("photo");
      else url.searchParams.set("photo", picker.value);
      link.href = url.href;
      if (code === language) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  // 點選清單或下拉選單都更新橘框中的照片，也同步更新照片替代文字。
  function showPhoto(link) {
    if (!link) return;
    const { key, image: path, alt } = link.dataset;
    picker.value = key;
    image.src = path;
    image.alt = copy?.alt[key] ?? alt;
    image.parentElement.dataset.photo = key;
    caption.textContent = link.textContent;
    updateLanguageLinks();
  }

  function findPhoto(key) {
    return links.find((link) => link.dataset.key === key);
  }

  links.forEach((link) => {
    picker.add(new Option(link.textContent, link.dataset.key));
    link.addEventListener("click", () => showPhoto(link));
  });

  picker.addEventListener("change", () => showPhoto(findPhoto(picker.value)));
  window.addEventListener("hashchange", updateLanguageLinks);
  showPhoto(findPhoto(currentUrl.searchParams.get("photo")) ?? links[0]);
  document.getElementById("picker-wrap").hidden = false;
})();
