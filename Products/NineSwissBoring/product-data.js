/** NineSwiss 車床內孔車削。配對與欄位含義依專冊第 6 頁及 CuttingData/Catalog/nineswiss.js 維護。 */
const PRODUCT_PAGE_DATA = {
  "productName": "NineSwiss Modular Head Boring Tool",
  "downloads": [
    {
      "title": "NineSwiss Catalog · DL (p. 6)",
      "image": "../../img/turning.png",
      "href": "https://nine9.jic-tools.com.tw/upload_files/download/catalog/NineSwiss/NineSwiss_Modular_Head_Turning_Tool_Holder_System_for_Swiss_Type_Machine_JIC.pdf#page=6"
    },
    {
      "title": "DL Internal Turning · Tool Finder",
      "image": "../../img/turning.png",
      "href": "../../Machining/Turning/index.html?application=boring"
    }
  ],
  "programming": {
    "title": "NC Program Generator",
    "desc": "NC programming support for NineSwiss DL internal turning on Swiss-type lathes.",
    "href": ""
  },
  "faqs": [
    {
      "topic": "Turning · NineSwiss",
      "question": "走心式車床要做內孔車削，該從哪裡選刀？",
      "answer": "在 Turning（車削）選擇 Internal turning · DL，即可查找 NineSwiss DL 內孔刀桿與刀座。外徑車削與切斷請選同一分類下的 DM12。"
    },
    {
      "topic": "DL · 刀座與刀桿",
      "question": "怎麼確認 DL 刀桿與刀座能配對？",
      "answer": "先核對車床刀位可安裝的刀座柄徑。NineSwiss 專冊第 6 頁列有 Ø20 mm 和 Ø22 mm 兩種。再比對刀桿與刀座的介面代號，兩者須同為 DL06、DL08 或 DL10。\n\n例如 DL08-0750W-085L-CC04 刀桿可依機台柄徑搭配 SL20-DL08-80L 或 SL22-DL08-80L。"
    },
    {
      "topic": "DL · 型錄尺寸",
      "question": "能從型錄的 Ød 和 L1 直接判定最小加工孔徑與最大孔深嗎？",
      "answer": "目前僅能用這兩個欄位比對刀桿規格。要確認加工範圍，請提供刀桿與刀座型號、刀片料號、預孔與成品孔徑、加工深度及安裝空間，交由原廠核對。"
    },
    {
      "topic": "DL · 刀片",
      "question": "可以直接用 CC…04 訂購刀片或查切削參數嗎？",
      "answer": "CC…04 是 DL08 的刀片座型標示。訂購前請核對完整刀片型號與牌號。切削速度與進給還需要依工件材料、硬度及實際工況向原廠確認。"
    }
  ]
};
