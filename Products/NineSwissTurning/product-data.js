/** NineSwiss 車床外徑車削與切斷。依專冊第 3–5 頁及 CuttingData/Catalog/nineswiss.js 維護。 */
const PRODUCT_PAGE_DATA = {
  "productName": "NineSwiss Modular Head Turning Tool",
  "downloads": [
    {
      "title": "NineSwiss Catalog · DM12 (pp. 3–5)",
      "image": "../../img/turning.png",
      "href": "https://nine9.jic-tools.com.tw/upload_files/download/catalog/NineSwiss/NineSwiss_Modular_Head_Turning_Tool_Holder_System_for_Swiss_Type_Machine_JIC.pdf#page=3"
    },
    {
      "title": "DM12 Turning & Parting · Tool Finder",
      "image": "../../img/turning.png",
      "href": "../../Machining/Turning/index.html?product=nine-swiss-turning"
    }
  ],
  "programming": {
    "title": "NC Program Generator",
    "desc": "NC programming support for NineSwiss DM12 external turning and parting on Swiss-type lathes.",
    "href": ""
  },
  "faqs": [
    {
      "topic": "Turning · NineSwiss",
      "question": "走心式車床要做外徑車削或切斷，該選哪一組刀具？",
      "answer": "在 Turning（車削）選擇 External turning · DM12 查找外徑車刀頭，或選擇 Parting · DM12 查找切斷刀頭。兩種工法都使用 DM12 介面的刀桿。內孔車削請選同一分類下的 DL 系列。"
    },
    {
      "topic": "DM12 · 刀桿",
      "question": "如何依車床刀位選擇方柄或圓柄刀桿？",
      "answer": "先核對機台刀位的夾持形狀與尺寸。NineSwiss 專冊第 3–5 頁列有三種刀桿。\n\n- 方柄 12 × 16 mm 對應 DM12-1216R-85H。\n- 方柄 16 × 16 mm 對應 DM12-1616R-85H。\n- 圓柄 Ø20 mm 對應 SL20-DM12-56H。\n\n選好刀桿後，還需核對裝上刀頭後的機台空間。"
    },
    {
      "topic": "DM12 · 外徑車削",
      "question": "VBGT110304 和 VCGT110304 各搭配哪一個刀頭？",
      "answer": "VBGT110304 搭配 DM12-SVJBR-0625-11，VCGT110304 搭配 DM12-SVJCR-0625-11。選型時可先在 DM12 insert 選取完整刀片型號，再核對刀頭與刀桿。"
    },
    {
      "topic": "DM12 · 切斷",
      "question": "DM12-C1SCR02125 切斷刀頭有哪些刀片可查？",
      "answer": "Nine9 新產品手冊第 10 頁列出鋼用的 N9C1020N0002-NC2032，以及鋁、銅用的 N9C1020N0002-XP9001。實際切斷直徑、切削速度與進給仍需依工件材質、硬度及機台條件向原廠確認。"
    }
  ]
};
