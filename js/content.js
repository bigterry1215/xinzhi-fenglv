/* =========================================================
   心之風旅：遊戲內容設定檔
   ---------------------------------------------------------
   據點、任務卡、心風獸台詞都在這裡。
   之後接上 Google 試算表後台，試算表的內容會蓋過這裡的預設值，
   社工直接改試算表就好，不用碰這個檔案。
   換據點：只要改 LOCATIONS 裡的名稱、經緯度、地址等欄位。
   ========================================================= */
window.CONTENT = {

  /* 五個情緒區域：一個顏色＋一個圖示＋一隻心風獸 */
  ZONES: [
    { id: 'mist',   name: '迷霧之丘', town: '北埔鄉', sel: '自我覺察',   color: '#8FB0C4', icon: 'cloud',   creature: 'ghost'  },
    { id: 'fire',   name: '火光谷', town: '竹東鎮',   sel: '自我管理',   color: '#E0833F', icon: 'flame',   creature: 'dragon' },
    { id: 'moss',   name: '苔石原', town: '新竹市',   sel: '社會覺察',   color: '#86A367', icon: 'leaf',    creature: 'giant'  },
    { id: 'vine',   name: '藤結林', town: '芎林鄉',   sel: '人際技巧',   color: '#B8643E', icon: 'knot',    creature: 'vine'   },
    { id: 'cross',  name: '岔路門', town: '橫山鄉',   sel: '負責任決策', color: '#4F6D8A', icon: 'compass', creature: 'keeper' }
  ],

  /* 心風獸：idle 生氣（還沒平靜）、mid 稍微冷靜（據點完成 1、2 個；委託時）、calm 平靜（3 個據點都完成，變成好朋友）。
     v0.8：初次登場時自己說出名字（first 裡的 hi），之後都用小名 nick 稱呼。
     stg.meet：第 2、3 個據點和變成好朋友以後再來時的第一句話；stg.calm：第 1、2 個據點安撫完的話；stg.friend：第 3 個據點完成、變成好朋友。 */
  CREATURES: {
    dragon: {
      nick: '小焰', catch: '吼！……不是，我是說……',
      calmName: '火龍小焰', name: '生氣火龍', zone: 'fire', mood: 'angry', feel: '生氣',
      first: '我、我是火龍小焰！你們是誰？不要靠太近，我會噴到你們！', meet: '是你們！上次幫我點掉火星的那兩個人。',
      species: '火龍', hi: '我是火龍小焰。', mid: 'assets/creatures/dragon-mid.webp', head: 'assets/creatures/dragon-head.webp',
      stg: { meet: ['你們又來了！上次陪我以後，我的火小了一點……可是失衡之風一吹，尾巴又開始冒火了！', '最後一次了！再陪我一次，我的火就能完全變成暖暖的小燈。', '好朋友，你們來了！失衡之風又讓我有點生氣了，可以再陪我一下嗎？'], calm: ['呼……我稍微冷靜下來了，謝謝你們。', '呼……火又小了一點，謝謝你們又來陪我。'], friend: '我完全平靜下來了！火變成暖暖的小燈。我要搬去風之家，跟你們一起住！' },
      idle: 'assets/creatures/dragon-idle.webp', calm: 'assets/creatures/dragon-calm.webp',
      appear: '吼！排好久的隊，還有人插隊！我的尾巴都冒火了！',
      right:  '對！我在生氣。被說中了，好像沒那麼燙了。',
      wrong:  '其實我是在生氣啦……肚子裡熱熱的，好想大叫。',
      calmed: '呼……火變小了，變成暖暖的小燈。謝謝你們陪我。',
      night:  '今天玩得好累，火龍要縮成一團睡覺囉。'
    },
    giant: {
      nick: '小岩', catch: '嗯……（小聲）你看得見我嗎？',
      calmName: '小巨人小岩', name: '孤單小巨人', zone: 'moss', mood: 'sad', feel: '孤單',
      by: 'dragon', intro: '小焰請你們幫忙送一封道歉信給牠最好的朋友小岩。',
      first: '……我、我是小巨人小岩。這是小焰寫給我的信嗎？上次牠一生氣就噴火，把我嚇跑了……我還沒準備好見牠。', meet: '你們真的來了……我以為不會有人來找我。',
      species: '小巨人', hi: '我是小巨人小岩。', mid: 'assets/creatures/giant-mid.webp', head: 'assets/creatures/giant-head.webp',
      stg: { meet: ['你們又來看我了！可是失衡之風一吹，我又覺得大家好像都看不見我……', '再陪我一次就好，我想試著自己走到小焰身邊。', '好朋友，你們來了！失衡之風又讓我有點孤單了，可以陪我坐一下嗎？'], calm: ['我稍微好一點了……小焰的信，我又看了一次。謝謝你們看見我。', '我的石頭心又軟了一點，謝謝你們又來找我。'], friend: '我不孤單了！我要跟小焰說：「沒關係，我們還是好朋友。」我要搬去風之家，跟小焰和你們一起住！' },
      idle: 'assets/creatures/giant-idle.webp', calm: 'assets/creatures/giant-calm.webp',
      appear: '大家都好忙，走來走去……都沒有人看見我。',
      right:  '嗯，我有點難過。你們看見我了，真好。',
      wrong:  '其實我是有點難過，因為覺得只有自己一個。',
      calmed: '原來有人願意陪我，我的石頭心變得軟軟的。',
      night:  '小巨人要靠著大石頭休息了，明天見。'
    },
    ghost: {
      nick: '霧霧', catch: '那個……我是不是……有點害怕？',
      calmName: '迷霧幽靈霧霧', name: '害怕迷霧幽靈', zone: 'mist', mood: 'scared', feel: '害怕',
      by: 'giant', intro: '小岩說霧霧以前都躲在牠身後，現在找不到了，請你們幫忙找找。',
      first: '誰、誰在那裡？我、我是迷霧幽靈霧霧……小岩說你們會來，可是我好害怕。', meet: '霧裡有兩個影子……是你們嗎？我記得你們的聲音。',
      species: '迷霧幽靈', hi: '我是迷霧幽靈霧霧。', mid: 'assets/creatures/ghost-mid.webp', head: 'assets/creatures/ghost-head.webp',
      stg: { meet: ['你們又來了！霧淡了一點，可是失衡之風一吹，霧又飄回來了……', '再陪我一次，我想把最後的霧都吹走。', '好朋友，你們來了！失衡之風又讓我有點害怕了，可以牽著我走一下嗎？'], calm: ['霧淡了一點，我稍微不那麼怕了，謝謝你們。', '霧又散了一點，我看得見更遠的地方了，謝謝你們。'], friend: '霧都散了！我看見天空，也看見你們了。我要搬去風之家，跟你們一起住！' },
      idle: 'assets/creatures/ghost-idle.webp', calm: 'assets/creatures/ghost-calm.webp',
      appear: '霧好大……我看不清楚自己在哪裡，心怦怦跳。一害怕，霧就變得更大了。',
      right:  '對，我好害怕。說出來以後，霧好像淡了一點。',
      wrong:  '其實我是在害怕，看不清楚的時候會這樣。',
      calmed: '霧散開了！我看見天空，也看見你們了。',
      night:  '霧要回到山上睡覺了，晚安。'
    }
    ,
    vine: {
      nick: '藤藤', catch: '我先說！……啊，好啦，你先說。',
      calmName: '藤藤', name: '委屈藤藤', zone: 'vine', mood: 'sad', feel: '難過委屈',
      by: 'ghost', intro: '霧散開以後，霧霧聽見藤結林裡一直有人在嘆氣。',
      first: '你們就是霧霧說的那一隊嗎？我是藤藤……嗚，小葉都不聽我說，我好委屈。', meet: '你們來了！我一直好想有人聽我說說話。',
      species: '藤藤', hi: '我是藤藤。', mid: 'assets/creatures/vine-mid.webp', head: 'assets/creatures/vine-head.webp',
      stg: { meet: ['你們又來了！結鬆了一點，可是失衡之風一吹，我又想起被小葉打斷的事……', '再陪我一次，我想把最後一個結解開。', '好朋友，你們來了！失衡之風又讓我有點委屈了，可以聽我說說嗎？'], calm: ['結鬆了一點點，我稍微好過一些了，謝謝你們。', '又解開一個結了，謝謝你們好好聽我說。'], friend: '結都解開了！我要和小葉一起搬去風之家，跟你們一起住！' },
      idle: 'assets/creatures/vine-idle.webp', calm: 'assets/creatures/vine-calm.webp',
      appear: '我跟小葉吵架了，牠都不聽我說完就走掉……我好難過、好委屈，眼淚一直掉，藤蔓也跟著打結，動都動不了！',
      right:  '對，我好委屈。有人懂我，結好像鬆了一點。',
      wrong:  '其實我是又難過又委屈，因為我覺得小葉不聽我說。',
      calmed: '結解開了！我想去找小葉，先聽牠說，再說我的想法。',
      night:  '藤藤要捲成一圈睡覺了，晚安。'
    },
    keeper: {
      nick: '咕咕', catch: '等等，讓我再想一下……',
      calmName: '貓頭鷹咕咕', name: '緊張貓頭鷹', zone: 'cross', mood: 'scared', feel: '緊張擔心',
      by: 'vine', intro: '藤藤和小葉和好以後，說回風車村的路被岔路門擋住了。',
      first: '停！我、我是貓頭鷹咕咕。你們是來問路的嗎？拜託不要問我，我好緊張，好擔心選錯……', meet: '是藤藤說的小旅人！你們可以陪我一起選嗎？',
      species: '貓頭鷹', hi: '我是貓頭鷹咕咕。', mid: 'assets/creatures/keeper-mid.webp', head: 'assets/creatures/keeper-head.webp',
      stg: { meet: ['你們又來了！上次選完我安心一點，可是失衡之風一吹，我又開始擔心選錯……', '再陪我一次，我想自己選一次看看。', '好朋友，你們來了！失衡之風又讓我有點緊張了，可以陪我想一想嗎？'], calm: ['我稍微安心一點了，謝謝你們陪我選。', '我又敢多走一步了，謝謝你們。'], friend: '我不怕選錯了！我要搬去風之家幫你們看路，也跟你們一起住！' },
      idle: 'assets/creatures/keeper-idle.webp', calm: 'assets/creatures/keeper-calm.webp',
      appear: '往左？往右？上次我選錯，風就把葉片吹散了……我好擔心再選錯，緊張到頭一直轉，連一步都不敢走。',
      right:  '對，我好緊張、好擔心。被你們說中，心比較穩了。',
      wrong:  '其實我是在擔心，怕選錯了又害大家受傷。',
      calmed: '我想清楚了！就算走錯，也可以再回頭。謝謝你們陪我選。',
      night:  '貓頭鷹要守夜囉，你們好好睡。'
    }
  },

  /* 遠征據點：一個領地對應一個真實鄉鎮，每個領地 4 個據點（含 1 個圖書館或親子館）。
     去其中 1 個就能完成那一章（葉片轉起來、拿禮物）；其他是加分探訪。
     v0.9.1 據點盤點：拿掉查不到實體或不適合的點，換成有正式地址、近年仍有人去的親子據點。
     stage：章節順序（同一領地的景點相同）。lead：這一章的主要地點（首頁推薦）。
     有劇本的章節（火光谷、藤結林、岔路門）用 chapters.js 的 CHAPTERS＋SPOTS；
     其他領地先用 tasks 三個小任務。
     lon/lat 是依地址估的，上線前要用 Google 地圖對一次座標。
     demoCode：只在「試玩模式」使用的固定密語；接上後台後改用一次一碼。 */
  /* tag：據點名稱下面那一行短標籤（要不要錢、什麼時候休）。改 fee／hours 時要一起改。
     closed：每週固定休館的日子（0=週日、1=週一…），當天會變成醒目的提醒；公告制的不要填。safe：一定要先看到的安全提醒。 */
  LOCATIONS: [
    /* ---- 火光谷＝竹東鎮（小焰，生氣・自我管理） ---- */
    { id: 'L04', stage: 1, lead: true, active: true, name: '竹東台泥公園', zone: 'fire', town: '竹東鎮',
      lon: 121.093607, lat: 24.728773, address: '新竹縣竹東鎮東寧路一段（國光客運竹東站對面）',
      fee: '免費', tag: '免費・24 小時', hours: '24 小時', note: '3 座大滑梯加大沙坑', demoCode: '1111', tasks: [] },
    { id: 'L01', stage: 1, active: true, name: '竹東鐵道親子公園', zone: 'fire', town: '竹東鎮',
      lon: 121.093, lat: 24.744, address: '新竹縣竹東鎮北興路一段（沛納海社區旁）', navQ: '竹東鐵道親子公園',
      fee: '免費', tag: '免費・全日', hours: '全日', note: '攀爬山丘、隧道、滾輪溜滑梯、鳥巢鞦韆；沒有附設停車場', demoCode: '1112', tasks: [] },
    { id: 'L02', stage: 1, active: true, name: '竹東生態河濱公園', zone: 'fire', town: '竹東鎮',
      lon: 121.088264, lat: 24.746904, address: '新竹縣竹東鎮頭前溪畔',
      fee: '免費', tag: '免費・24 小時', hours: '24 小時', note: '河邊步道，2 月中到 3 月初有櫻花', demoCode: '1113', tasks: [] },
    /* v0.8.3 公共資源據點：免費、下雨也能去 */
    { id: 'L20', stage: 1, active: true, name: '竹東鎮立圖書館', zone: 'fire', town: '竹東鎮', lon: 121.0905, lat: 24.7325, address: '新竹縣竹東鎮環山路 1 號', navQ: '竹東鎮立圖書館', fee: '免費', tag: '免費・開放時間先查', hours: '依圖書館公告，出發前請先查', note: '室內，下雨也能來；有兒童書區，可辦借書證', demoCode: '1114', tasks: [] },

    /* ---- 苔石原＝新竹市（小岩，孤單・社會覺察） ---- */
    { id: 'L09', stage: 2, lead: true, active: true, name: '新竹市立動物園', zone: 'moss', town: '新竹市東區',
      lon: 120.980016, lat: 24.800186, address: '新竹市東區食品路（新竹公園內）',
      fee: '大人 50 元，6 歲以下免費', tag: '大人 50 元・週一休', closed: [1], hours: '9:00–17:00，週一休', note: '竹市 12 歲以下免費；外縣市 6 到 12 歲 25 元', demoCode: '2221',
      tasks: [
        { title: '動物心情猜猜看', guide: '找三隻動物，看牠的臉和動作，猜猜牠現在是什麼心情。你怎麼看出來的？' },
        { title: '落單的那一隻', guide: '找一隻自己待在一旁的動物。想一想：牠是想休息，還是有點孤單？牠可能需要什麼？' },
        { title: '說聲謝謝', guide: '找一位照顧動物的工作人員或清潔人員，對他說「謝謝你」。說完看看他的表情。' }
      ] },
    { id: 'L25', stage: 2, active: true, name: '南寮漁港', zone: 'moss', town: '新竹市北區',
      lon: 120.925, lat: 24.848, address: '新竹市北區南寮街 261 號', navQ: '新竹南寮漁港',
      fee: '免費（租腳踏車、點心自費）', tag: '免費・全日', hours: '全日', note: '大草地可以放風箏；海邊風大，記得帶外套', demoCode: '2222', tasks: [] },
    { id: 'L27', stage: 2, active: true, name: '新竹市消防博物館', zone: 'moss', town: '新竹市北區',
      lon: 120.9665, lat: 24.8065, address: '新竹市北區中山路 4 號', navQ: '新竹市消防博物館',
      fee: '免費', tag: '免費・週一休', closed: [1], hours: '週一休，出發前請先查', note: '室內，下雨也能來；可以換裝當小小消防員', demoCode: '2225', tasks: [] },
    /* v0.8.3 公共資源據點：免費、下雨也能去 */
    { id: 'L21', stage: 2, active: true, name: '香山親子館', zone: 'moss', town: '新竹市香山區', lon: 120.9265, lat: 24.781, address: '新竹市香山區育德街 188 號', navQ: '新竹市香山親子館', fee: '免費（0 到 12 歲，可能查證件）', tag: '免費・週一休・分場次', closed: [1], hours: '週二到週日，10:00、13:30、15:30 三個場次，可上網預約或現場登記', note: '室內遊戲區、扮家家酒、繪本區，下雨也能來', demoCode: '2224', tasks: [] },

    /* ---- 迷霧之丘＝北埔鄉（霧霧，害怕・自我覺察） ---- */
    { id: 'L03', stage: 3, lead: true, active: true, name: '北埔冷泉', zone: 'mist', town: '北埔鄉',
      lon: 121.0724, lat: 24.663, address: '新竹縣北埔鄉外坪村',
      fee: '免費', tag: '免費・週二清池', closed: [2], closedWhy: '清池日', safe: '現場沒有管理員，孩子全程牽手', hours: '全日，週二清池', note: '水溫 10 到 20°C，適合夏天泡腳；需開車或騎車。現場沒有管理員：幼兒全程牽手，不要進深水區，溪石很滑', demoCode: '3331',
      tasks: [
        { title: '冷水的感覺', guide: '腳慢慢放進冷水。說出身體的感覺：冷、刺刺的、心怦怦跳？等一下，感覺有沒有變？' },
        { title: '害怕溫度計', guide: '放腳進去之前，用手比一比「有多害怕」（1 到 5）。放進去以後再比一次，變了嗎？' },
        { title: '我做得很好', guide: '說一件今天自己有點怕、但還是試了的事。嚮導也說一件。' }
      ] },
    { id: 'L08', stage: 3, active: true, name: '北埔老街', zone: 'mist', town: '北埔鄉',
      lon: 121.0575, lat: 24.6995, address: '新竹縣北埔鄉（慈天宮一帶）',
      fee: '免費', tag: '免費・全日', hours: '全日', note: '客家小吃與老屋，假日人多', demoCode: '3332',
      tasks: [
        { title: '安心的東西', guide: '人多的時候牽好手。找一個「讓你覺得安心」的東西，拍下來，說說為什麼。' },
        { title: '心跳偵探', guide: '走到人最多的地方，把手放在胸口：心跳快還是慢？再走到安靜的角落，比比看。' },
        { title: '說出來', guide: '小聲跟嚮導說：「我剛剛有一點……」把感覺說出來。說不出來也可以用心情臉。' }
      ] },
    { id: 'L16', stage: 3, active: true, name: '綠世界生態農場', zone: 'mist', town: '北埔鄉',
      lon: 121.071344, lat: 24.698922, address: '新竹縣北埔鄉大湖村 7 鄰 20 號',
      fee: '全票 380 元、半票 320 元，未滿 3 歲免費（2026 年資料，出發前請再查官網）', tag: '全票 380 元・開放時間先查', hours: '依農場公告', note: '羊駝、鵜鶘、樹懶，可以待一整天', demoCode: '3333',
      tasks: [
        { title: '遠遠看一下', guide: '遇到有點怕的動物時，先站遠一點觀察。說說看：「我有一點害怕，因為……」' },
        { title: '慢慢靠近', guide: '如果想靠近，就一步一步慢慢來，每走一步停下來呼吸一次。不想靠近也完全沒關係。' },
        { title: '像心情的東西', guide: '找一個看起來「像你今天心情」的東西，可以是葉子、雲或動物。說說為什麼像。' }
      ] },
    /* v0.8.3 公共資源據點：免費、下雨也能去 */
    { id: 'L22', stage: 3, active: true, name: '北埔鄉立圖書館', zone: 'mist', town: '北埔鄉', lon: 121.057, lat: 24.699, address: '新竹縣北埔鄉北埔街 90 號 4 樓', navQ: '北埔鄉立圖書館', fee: '免費', tag: '免費・開放時間先查', hours: '依圖書館公告，出發前請先查', note: '室內，下雨也能來；離北埔老街很近', demoCode: '3334', tasks: [] },

    /* ---- 藤結林＝芎林鄉（藤藤，難過委屈・人際技巧） ---- */
    { id: 'L10', stage: 4, active: true, name: '紙寮窩造紙工坊', zone: 'vine', town: '芎林鄉',
      lon: 121.083171, lat: 24.780352, address: '新竹縣芎林鄉文林村 10 鄰紙寮窩 10-3 號', fee: '導覽、DIY 各約 150 元起（請先預約）', tag: '約 150 元起・要先預約', hours: '8:00–17:00，建議先預約',
      note: '古法造紙與植物拓染，可以一起動手做紙', demoCode: '4441', tasks: [] },
    { id: 'L26', stage: 4, lead: true, active: true, name: '芎林公一方口獅公園', zone: 'vine', town: '芎林鄉',
      lon: 121.0925, lat: 24.7745, address: '新竹縣芎林鄉光明六街 119 號（文盛街、文強街口）', navQ: '芎林公一方口獅公園',
      fee: '免費', tag: '免費・全日', hours: '全日', note: '客家方口獅大遊具、共融鞦韆、沙坑（旁邊有沖洗設備）', demoCode: '4442', tasks: [] },
    { id: 'L28', stage: 4, active: true, name: '鄧雨賢音樂文化公園', zone: 'vine', town: '芎林鄉',
      lon: 121.0905, lat: 24.7705, address: '新竹縣芎林鄉文山路 131 巷', navQ: '鄧雨賢音樂文化公園',
      fee: '免費', tag: '免費・全日', hours: '全日', note: '紀念〈望春風〉作曲家鄧雨賢的公園', demoCode: '4445', tasks: [] },
    /* v0.8.3 公共資源據點：免費、下雨也能去 */
    { id: 'L23', stage: 4, active: true, name: '芎林鄉立圖書館', zone: 'vine', town: '芎林鄉', lon: 121.092, lat: 24.774, address: '新竹縣芎林鄉文山路 290 號', navQ: '芎林鄉立圖書館', fee: '免費', tag: '免費・開放時間先查', hours: '依圖書館公告，出發前請先查', note: '室內，下雨也能來；有兒童書區', demoCode: '4444', tasks: [] },

    /* ---- 岔路門＝橫山鄉（咕咕，緊張擔心・負責任決策） ---- */
    { id: 'L18', stage: 5, lead: true, active: true, name: '合興車站', zone: 'cross', town: '橫山鄉',
      lon: 121.154595, lat: 24.716782, address: '新竹縣橫山鄉中山街一段 17 號', fee: '車站免費；迷你小火車另收小額車資',
      tag: '車站免費・9:00–17:00', hours: '9:00–17:00，小火車假日才開', note: '有好幾股分岔的舊軌道', demoCode: '5551', tasks: [] },
    { id: 'L19', stage: 5, active: true, name: '內灣老街', zone: 'cross', town: '橫山鄉',
      lon: 121.1825, lat: 24.7055, address: '新竹縣橫山鄉內灣村（內灣車站旁）', fee: '免費（點心自費）', tag: '免費・全日', hours: '全日，假日人多',
      note: '搭內灣線到終點站內灣站', demoCode: '5552', tasks: [] },
    { id: 'L29', stage: 5, active: true, name: '內灣吊橋', zone: 'cross', town: '橫山鄉',
      lon: 121.1835, lat: 24.7045, address: '新竹縣橫山鄉內灣村（內灣老街旁）', navQ: '內灣吊橋',
      fee: '免費', tag: '免費・全日', hours: '全日', note: '吊橋有人數限制，請不要搖晃；離內灣車站步行幾分鐘', demoCode: '5555', tasks: [] },
    /* v0.8.3 公共資源據點：免費、下雨也能去 */
    { id: 'L24', stage: 5, active: true, name: '橫山鄉立圖書館', zone: 'cross', town: '橫山鄉', lon: 121.116, lat: 24.72, address: '新竹縣橫山鄉新興村新興街 67 巷 7 號', navQ: '橫山鄉立圖書館', fee: '免費', tag: '免費・開放時間先查', hours: '依圖書館公告，出發前請先查', note: '室內，下雨也能來；有兒童書區', demoCode: '5554', tasks: [] },
  ],

  /* 家長須知（v0.8.3）：去過的家長回報，社工在試算表「設施回報」勾「社工確認」後才顯示在據點頁 */
  FACILITY: [
    ['wc', '🚻 廁所', ['有', '沒有']],
    ['baby', '🍼 尿布台或哺乳室', ['有', '沒有']],
    ['park', '🅿️ 停車', ['好停', '難停', '沒有停車場']],
    ['stroller', '👶 嬰兒車', ['好推', '不好推']],
    ['rain', '☔ 下雨天', ['可以玩', '不適合']]
  ],

  /* 社區探索卡：五區各3張。quick:true 的是「只有5分鐘」快速卡。
     用語避免提到爸爸媽媽、花錢、旅遊，統一用「照顧你的人」。 */
  COMMUNITY_CARDS: [
    { id: 'C01', zone: 'mist',  quick: true,  title: '天空的顏色',   guide: '抬頭看天空，今天的天空像什麼心情？用一個心情臉回答。' },
    { id: 'C02', zone: 'mist',  quick: false, title: '五種聲音',     guide: '站著不動，閉上眼睛，一起數出聽到的五種聲音。哪一種讓你最舒服？' },
    { id: 'C03', zone: 'mist',  quick: true,  title: '身體天氣',     guide: '摸摸肩膀、肚子、手心。身體現在是晴天、陰天，還是下雨？',
      note: { by: 'kid', q: '請小旅人說一說：身體哪裡是晴天、哪裡是下雨？照他的話記下來。', ph: '例如：肚子是陰天，因為早上被罵了' } },
    { id: 'C04', zone: 'fire',  quick: true,  title: '紅燈停一停',   guide: '過馬路等紅燈時，一起慢慢吸氣、吐氣，數到綠燈亮。' },
    { id: 'C05', zone: 'fire',  quick: false, title: '慢慢走一條街', guide: '用比平常慢一倍的速度走一小段路。慢慢走時，你發現了什麼平常沒看到的東西？' },
    { id: 'C06', zone: 'fire',  quick: false, title: '生氣溫度計',   guide: '說一件最近讓你有點生氣的事，用手指比 1 到 5 說說有多生氣，再一起深呼吸三次。' },
    { id: 'C07', zone: 'moss',  quick: true,  title: '找一張笑臉',   guide: '在附近找一個在笑的人（或海報上的人），猜猜他為什麼開心。' },
    { id: 'C08', zone: 'moss',  quick: false, title: '小狗小貓的心情', guide: '找一隻路上的小動物，看牠的耳朵和尾巴，猜猜牠現在是什麼心情。' },
    { id: 'C09', zone: 'moss',  quick: false, title: '誰需要幫忙',   guide: '走一小段路，找找看有沒有人看起來需要幫忙。我們可以怎麼做？' },
    { id: 'C10', zone: 'vine',  quick: true,  title: '打招呼',       guide: '對一位鄰居或店員微笑說「你好」。他有回應你嗎？你的感覺是什麼？' },
    { id: 'C11', zone: 'vine',  quick: false, title: '一起做一件事', guide: '和照顧你的人一起完成一件小事，例如撿起一片垃圾或幫植物澆水。' },
    { id: 'C12', zone: 'vine',  quick: false, title: '說謝謝',       guide: '想一個今天幫過你的人，一起說出要謝謝他的一件事。' },
    { id: 'C13', zone: 'cross', quick: true,  title: '左邊還是右邊', guide: '走到路口，讓小旅人決定往哪走，再說說為什麼這樣選。' },
    { id: 'C14', zone: 'cross', quick: false, title: '安全小隊長',   guide: '走一段路，請小旅人當隊長，找出三個要小心的地方。' },
    { id: 'C15', zone: 'cross', quick: false, title: '兩個選擇',     guide: '今天想做兩件事但只能選一件，一起說說選了哪一件、放下了什麼。' }
  ],

  /* 新手關 */
  TUTORIAL: {
    title: '新手啟程',
    intro: '歡迎來到心之風旅！我們先一起做一張練習卡，完成就能蓋下第一個足跡章。',
    cardId: 'C03'
  },

  /* 心情臉：一套6張 */
  MOODS: [
    { id: 'happy',     name: '開心', color: '#F2C14E' },
    { id: 'angry',     name: '生氣', color: '#E0833F' },
    { id: 'sad',       name: '難過', color: '#8FB0C4' },
    { id: 'scared',    name: '害怕', color: '#9C8FC4' },
    { id: 'surprised', name: '驚訝', color: '#E6A0A8' },
    { id: 'calm',      name: '平靜', color: '#86A367' }
  ],

  /* 安撫方法 */
  SOOTHE: [
    { id: 'breath', name: '深呼吸',   how: '一起吸氣4秒、停一下、吐氣6秒，做3次。' },
    { id: 'say',    name: '說出感受', how: '幫心風獸說出來：「你是不是覺得……？」' },
    { id: 'stay',   name: '陪伴',     how: '靜靜陪在牠旁邊，一起數到10，輕輕拍拍牠。' },
    { id: 'share',  name: '分享',     how: '說一件讓自己開心的小事送給牠。' }
  ],

  /* v0.9.4 風之家互動：好朋友心風獸住在風之家以後，點牠會說話，也可以一起玩。不算進度、不給獎勵，單純好玩。
     talk：點牠時隨機說一句；why：「今天有心事」時，猜對心情以後牠說出發生了什麼事。 */
  HOME_PLAY: {
    dragon: { talk: ['今天的風暖暖的，我的小燈也亮亮的。', '我現在生氣的時候，會先吸一大口氣喔！', '你們今天有沒有遇到讓你冒火的事？跟我說說看。', '嘿嘿，被你點到好癢！'],
              why: '小巨人不小心踩到我的尾巴，我好想大叫！' },
    giant:  { talk: ['你們回來了！我一直在這裡等你們。', '我今天幫小焰撿了一顆圓圓的石頭。', '有人陪的感覺，暖暖的。', '今天是誰陪你玩呢？'],
              why: '大家都出門了，只剩我一個，我覺得好孤單。' },
    ghost:  { talk: ['今天的天空好清楚，我看得好遠。', '我現在不太怕黑了，因為有你們。', '你們今天有沒有一點點害怕的時候？', '呼呼～我飄過來了！'],
              why: '昨天晚上風好大，窗戶一直響，我好害怕。' },
    vine:   { talk: ['我今天跟小葉一起曬太陽。', '有話好好說出來，心裡的結就會鬆開。', '今天有沒有什麼想跟我說的話？', '嘻嘻，葉子被你點得沙沙響。'],
              why: '我跟小葉說話，牠都沒有在聽，我覺得好委屈。' },
    keeper: { talk: ['咕咕！我幫你們看好家了。', '選錯也沒關係，我們可以再想一次。', '明天想去哪裡？我們一起想一想。', '咕～被點到頭了！'],
              why: '明天要第一次去新地方，我好擔心會迷路。' }
  },

  /* 給嚮導的一句肯定（「今天夠了」用） */
  AFFIRM: [
    '今天願意陪孩子出門，就是很棒的事。',
    '你聽孩子說話的樣子，孩子會記得。',
    '累了就休息，好好照顧自己也很重要。',
    '每一小步都算數，謝謝你今天的陪伴。'
  ],

  STICKERS: [
    { id: 'cheer', name: '加油' },
    { id: 'wow',   name: '讚嘆' },
    { id: 'been',  name: '我也玩過' }
  ],

  /* 全村足跡共同目標 */
  VILLAGE_GOAL: { target: 100, reward: '集滿100個章，聚會加碼一個活動！' },

  /* 忘記密碼用的安全問題（不問伴侶與父母） */
  SECURITY_QUESTIONS: [
    '小旅人最喜歡吃的東西？',
    '小旅人最喜歡的玩偶叫什麼？',
    '家裡附近最常去的地方？',
    '小旅人最喜歡的顏色？'
  ],

  /* 創角選項 */
  AVATAR: {
    skin: ['#F6D7BF', '#E3B48F', '#B98463'],
    hair: ['短髮', '綁馬尾', '捲捲頭', '包包頭', '長髮'],
    hairColor: ['#3a2a20', '#7a5236', '#cfc8bd'],
    /* 配飾分部位（v0.5.3 起）：每個部位一格，可以同時戴好幾件。存在角色的 wear: { head: 'hat', hand: 'lantern', … } */
    /* 要加新部位：在這裡加一組 [代號, 名稱]，accItems 加配飾，art.js 的 DRAW 加畫法就好 */
    accSlots: [['head', '頭'], ['face', '臉'], ['neck', '脖子'], ['hand', '手'], ['back', '背'], ['waist', '腰'], ['feet', '腳'], ['pal', '夥伴']],
    /* zone：在那個領地的據點陪心風獸平靜下來（葉片第 1 格）才會解鎖，也是牠送的禮物 */
    accItems: {
      hat:       { name: '小帽子',     slot: 'head' },
      star:      { name: '星星髮夾',   slot: 'head' },
      leafcrown: { name: '葉子皇冠',   slot: 'head', zone: 'moss' },
      glasses:   { name: '眼鏡',       slot: 'face' },
      scarf:     { name: '圍巾',       slot: 'neck' },
      knot:      { name: '和好結項鍊', slot: 'neck', zone: 'vine' },
      bracelet:  { name: '彩色手環',   slot: 'hand' },
      lantern:   { name: '小火種提燈', slot: 'hand', zone: 'fire' },
      cloudcape: { name: '雲朵披風',   slot: 'back', zone: 'mist' },
      boots:     { name: '雨鞋',       slot: 'feet' },
      owlboots:  { name: '羽毛小靴',   slot: 'feet', zone: 'cross' },
      pouch:     { name: '小腰包',     slot: 'waist' },
      windpal:   { name: '小風球',     slot: 'pal', solo: true }   /* solo：全隊只有一個人能戴（v0.9.0） */
    },
    /* 舊存檔的單一配飾編號 → 新配飾（0 不戴） */
    accOld: [null, 'hat', 'scarf', 'star', 'glasses', 'lantern', 'leafcrown', 'cloudcape', 'knot', 'owlboots'],
    outfit: ['#E0833F', '#86A367', '#8FB0C4', '#B8643E', '#C97B9A', '#6E7FA8']
  },

  /* 小旅人的元氣：最多 3 格，附近走走一封委託用 1 格；據點關卡不用元氣。
     元氣只靠時間補：每 30 分鐘自動補 1 格（rest 清單目前沒有用到）。 */
  LANTERN: {
    max: 3,
    rest: [
      { title: '抱抱充電', do: '嚮導和小旅人抱抱，一起慢慢數到 10。', ask: '抱抱的時候，心裡是什麼顏色？' },
      { title: '三件好事', do: '輪流說出今天發生的一件好事，各說三件。', ask: '哪一件好事，你想明天再發生一次？' },
      { title: '喝水伸懶腰', do: '一起喝一杯水，再把手伸到最高，伸一個大懶腰。', ask: '身體現在覺得怎麼樣？' },
      { title: '手心畫圈圈', do: '嚮導在小旅人的手心慢慢畫圈圈，再交換。', ask: '慢慢的感覺，像什麼？' }
    ]
  },

  /* 技能卡（v0.8，收在「背包」）：完成委託學到跟委託有關的技能。
     第一次完成那封委託 → 學到新技能；再做一次同一封委託，或在生活中用了 3 次（背包按「我們用了」）→ 升級成加強版。
     據點安撫時也能出一張卡：fits 裡有那隻心風獸的心情，就是「選對了」，牠會冷靜得更快。
     from：哪一封委託（balloon 是序章小風教的）。 */
  SKILLS: {
    balloon: { name: '氣球呼吸', from: 'prologue', zone: 'fire', fits: ['angry', 'scared'], when: '生氣、緊張、心怦怦跳的時候', how: '用鼻子吸氣數 1、2、3，把肚子裡的氣球吹大；用嘴巴慢慢吐氣數 1、2、3、4。做 3 次。', plus: '吐氣的時候，在心裡說「我可以慢慢來」。' },
    wait:    { name: '等待數數', from: 'E01', zone: 'fire', fits: ['angry'], when: '排隊、等紅燈、等不及的時候', how: '一邊等，一邊數看到的紅色東西，數到 5。', plus: '數之前先做一次氣球呼吸，再開始數。' },
    snail:   { name: '蝸牛慢走', from: 'E02', zone: 'fire', fits: ['angry'], when: '心急、想用衝的時候', how: '用最慢的速度走 10 步，看看身邊有什麼。', plus: '慢慢走的時候，說出看到的 3 樣東西。' },
    detect:  { name: '表情偵探', from: 'E03', zone: 'moss', fits: ['sad'], when: '不知道別人在想什麼的時候', how: '看眼睛、嘴巴、眉毛，猜猜他的心情。', plus: '猜完問一句：「你是不是覺得……？」' },
    invite:  { name: '一起邀請', from: 'E04', zone: 'moss', fits: ['sad'], when: '看到有人一個人的時候', how: '走過去說：「要不要一起玩？」', plus: '對方說不要，也可以笑著說：「沒關係，下次再找你。」' },
    sounds:  { name: '五種聲音', from: 'E05', zone: 'mist', fits: ['scared'], when: '害怕、心慌慌的時候', how: '閉上眼睛（大人陪著），數出聽到的五種聲音。', plus: '再說出身體三個地方的感覺。' },
    weather: { name: '心情天氣', from: 'E06', zone: 'mist', fits: ['scared', 'sad'], when: '說不出自己是什麼感覺的時候', how: '用天氣說說看：晴天、多雲、下雨、打雷還是起霧？', plus: '說完天氣，再說「因為……」。' },
    greet:   { name: '微笑招呼', from: 'E07', zone: 'vine', fits: ['sad'], when: '想跟人說話、又不敢開口的時候', how: '看著對方的眼睛，微笑說「你好」。', plus: '說完你好，再多說一句「謝謝你」。' },
    team:    { name: '先說好分工', from: 'E08', zone: 'vine', fits: ['sad', 'angry'], when: '一起做事、怕吵架的時候', how: '開始前先說好：誰做什麼。', plus: '意見不一樣時說：「我們都想做好，怎麼辦？」' },
    reason:  { name: '想一想再選', from: 'E09', zone: 'cross', fits: ['scared'], when: '要做決定、怕選錯的時候', how: '先說出原因，再選一個。', plus: '走錯了也可以說：「沒關係，可以再回頭。」' },
    letgo:   { name: '選一個，放一個', from: 'E10', zone: 'cross', fits: ['scared', 'sad'], when: '兩個都想要、只能選一個的時候', how: '選一個，說出對放下的那一個有什麼感覺。', plus: '跟大人約好，下次做放下的那一個。' }
  },
  SKILL_UP: 3,

  /* 創角資料：稱謂、性別、年齡 */
  PROFILE: {
    titles: ['媽媽', '爸爸', '阿嬤', '阿公', '外婆', '外公', '阿姨', '叔叔', '姑姑', '舅舅', '哥哥', '姊姊', '其他'],
    genders: ['男', '女', '不想透露'],
    adultAges: ['20–29 歲', '30–39 歲', '40–49 歲', '50–59 歲', '60–69 歲', '70 歲以上'],
    kidAge: [3, 12]
  }
};
