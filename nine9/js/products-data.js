/* =========================================================
   Nine9 Product Families
   用意：
   以陣列集中管理產品總覽卡片；每筆資料定義名稱、分類、圖片、連結與可展開的簡介。
   1. 集中管理所有產品分類
   2. 未來新增產品只要修改這份檔案
   3. 前端 Card / Menu / Sidebar 都可共用
   4. 結構化方便維護
========================================================= */

// Machining 保留初篩；可用的相關產品直接開啟 Cutting Data 詳細工具。
// 未備妥工具的產品先查看 Cutting Data 狀態；僅提供補充用途的項目維持產品技術資料入口。
const PRODUCT_FAMILIES = [
  {
    title: "Spotting",
    image: "../img/spotting.png",
    href: "../Machining/Spotting/index.html",
    products: [
      { name: "ACE Spot Drill", href: "../CuttingData/AceSpotDrill/index.html?operation=spotting" },
      { name: "Micro Spot Drill", href: "../CuttingData/MicroSpotDrill/index.html?operation=spotting" },
      { name: "NC Spot Drill", href: "../CuttingData/NCSpotDrill/index.html?operation=spotting" }
    ]
  },

  {
    title: "Centering",
    image: "../img/centering.png",
    href: "../Machining/Centering/index.html",
    products: [
      { name: "i-Center Center Drill", href: "../CuttingData/ICenter/index.html" }
    ]
  },

  {
    title: "Drilling",
    image: "../img/drilling.png",
    href: "../Machining/Drilling/index.html",
    products: [
      // 相關產品直接開啟與 Cutting Data 相同的鑽孔設定工具。
      { name: "Super Drill", href: "../CuttingData/SuperDrill/index.html" },
      { name: "Super Power Drill", href: "../CuttingData/SuperPowerDrill/index.html" }
    ]
  },

  {
    title: "Boring",
    image: "../img/boring.png",
    href: "../Machining/Boring/index.html",
    products: [
      { name: "NineBore Boring Tool", href: "../CuttingData/NineBore/index.html" }
    ]
  },

  {
    title: "Milling",
    image: "../img/milling.png",
    href: "../Machining/Milling/index.html",
    products: [
      { name: "Power Mill", href: "../CuttingData/PowerMill/index.html" }
    ]
  },

  {
    title: "Helical Drilling",
    image: "../img/helix.png",
    href: "../Machining/NC_Helix_Drill/index.html",
    products: [
      { name: "NC Helix Drill", href: "../CuttingData/NCHelixDrill/index.html" }
    ]
  },

  {
    title: "Threading",
    image: "../img/threading.png",
    href: "../Machining/Threading/index.html",
    products: [
      { name: "MCC Thread Mill", href: "../CuttingData/MCCThreadMill/index.html" }
    ]
  },

  {
    title: "Engraving",
    image: "../img/engraving.png",
    href: "../Machining/Engraving/index.html",
    products: [
      { name: "X060", href: "../CuttingData/X060/index.html" },
      { name: "V060 / V045", href: "../CuttingData/V060/index.html" },
      { name: "W060", href: "../CuttingData/W060/index.html" },
      { name: "N9MT-W", href: "../CuttingData/N9MTW/index.html" },
      { name: "NC Spot Drill (product resources)", href: "../Products/NCSpotDrill/index.html" }
    ]
  },

  {
    title: "Chamfering & Corner Radii",
    image: "../img/chamfering.png",
    href: "../Machining/Chamfering_Corner_Radii/index.html",
    products: [
      { name: "Chamfer Mill", href: "../CuttingData/product.html?product=chamfer-mill" },
      { name: "ACE Spot Drill", href: "../CuttingData/AceSpotDrill/index.html?operation=chamfering" },
      { name: "NC Spot Drill", href: "../CuttingData/NCSpotDrill/index.html?operation=chamfering" },
      { name: "Corner Rounding RC Type", href: "../CuttingData/product.html?product=corner-rounding-rc" },
      { name: "Corner Rounding R Type", href: "../CuttingData/product.html?product=corner-rounding-r" }
    ]
  },

  {
    title: "Deburring",
    image: "../img/deburring.png",
    href: "../Machining/Deburring/index.html",
    products: [
      { name: "NC Deburring", href: "../CuttingData/product.html?product=nc-deburring" },
      { name: "MCC Deburring Mill", href: "../CuttingData/product.html?product=mcc-deburring" }
    ]
  },

  {
    title: "Turning",
    image: "../img/turning.png",
    href: "../Machining/Turning/index.html",
    products: [
      { name: "NineSwiss DM12 · External turning & parting", href: "../CuttingData/product.html?product=nine-swiss-turning" },
      { name: "NineSwiss DL · Internal turning", href: "../CuttingData/product.html?product=nine-swiss-boring" }
    ]
  },

  {
    title: "ER Taper-Shank Cutter",
    image: "../img/Ergo.png",
    href: "../Machining/ER_Taper-Shank_Cutter/index.html",
    products: [
      { name: "Ergo ER Taper-Shank Cutter", href: "../CuttingData/product.html?product=ergo-er" }
    ]
  }
];
