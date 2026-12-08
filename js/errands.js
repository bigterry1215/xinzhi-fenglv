/* =========================================================
   附近走走：心風獸的委託
   每封委託是一個 5 到 10 分鐘的小關卡，固定三段：
     風信（心風獸說出牠的困擾）→ 出任務（手機互動）→ 回聲（聊一聊、選心情）
   完成一封得到 1 根風羽毛，集 3 根蓋 1 個足跡章。
   link：跟哪一章練的是同一件事（顯示在風信箱，讓家長知道為什麼做）
   where：在哪裡做最合適
   step 欄位同 chapters.js，另外多四種互動：
     hunt   拍照尋寶：n 格，tag:true 時每張照片要選一個心情臉
     count  計數：小旅人每發現一次就按一下，target 為目標
     choice 選擇：options 每個都有心風獸的回應 reply
     timer  計時：seconds 秒，畫面上有慢慢爬的蝸牛
   ========================================================= */
STORY.ERRANDS = [
  /* ---------- 火光谷：自我管理（火龍） ---------- */
  {
    id: 'E01', zone: 'fire', creature: 'dragon', title: '等待大挑戰', minutes: 6,
    where: '紅綠燈、排隊、等公車都可以', link: '接續第一章：生氣的時候，讓身體慢下來',
    thanks: '原來等待的時候也可以不噴火！我要把這招教給谷裡的小火龍。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '火龍寄來一封冒煙的信：「我最討厭等！一等我就想噴火。你們出門的時候，遇到要等的時候，可以幫我試試看怎麼等嗎？」', tip: '等待是孩子最常生氣的時刻。這封委託就是把第一章學的呼吸，帶回日常生活。', btn: '好，我們幫你試' }
      ] },
      { name: '出任務', steps: [
        { type: 'choice', role: 'kid', id: 'body', title: '火龍問你', say: '等待的時候，你的身體哪裡最急？', options: [
          { t: '腳想跑', reply: '我也是！我的腳會一直跺地板。' },
          { t: '手想動', reply: '我的爪子也會抓來抓去。' },
          { t: '嘴巴想唸', reply: '對對對，我會一直說「好了沒」！' },
          { t: '肚子熱熱的', reply: '那就是我的火要冒出來了！' },
          { t: '都還好', reply: '哇，你好厲害，可以教我嗎？' }
        ] },
        { type: 'task', role: 'both', title: '找一個要等的時候', do: '下一次遇到紅燈、排隊或等車時，打開這一頁。等待的時候，跟著下一頁的氣球一起呼吸。', guideSay: '現在要等了，我們來幫火龍練習好不好？', tip: '如果現在沒有要等的事，可以先在家門口假裝等公車。孩子等不及的時候可以說：「我知道你很想玩，等待很難，我們一起數到 10。」', btn: '現在要等了！' },
        { type: 'breath', role: 'kid', rounds: 3, say: '一邊等，一邊跟著氣球呼吸。', calm: 2 },
        { type: 'count', role: 'kid', id: 'cnt', title: '數一數', say: '繼續等的時候，數一數你看到幾台紅色的車或摩托車，看到一台就按一下。', target: 5, unit: '台', calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'kid', q: '請小旅人說一說：下次要等很久的時候，他想用哪一招？照他的話記下來，下次等待時可以提醒他。', ph: '例如：數紅色的車，數到 5 就不急了' }, questions: ['剛剛等的時候，呼吸和數車，哪一個讓你比較不急？', '下次等很久的時候，你想用哪一招？'], tip: '把孩子選的招式記下來，下次直接說：「要不要用你的數車車大法？」' },
        { type: 'mood', role: 'kid', say: '小旅人，做完委託，你現在的心情是哪一個？' }
      ] }
    ]
  },
  {
    id: 'E02', zone: 'fire', creature: 'dragon', title: '蝸牛慢慢走', minutes: 8,
    where: '人行道、公園步道、巷子', link: '接續第一章：生氣的時候，讓身體慢下來',
    thanks: '慢慢走，世界變得好清楚。我剛剛還看到一朵小花呢！',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '火龍的信：「我走路都用衝的，衝太快就撞到東西，然後就生氣。你們可以用蝸牛的速度走走看，告訴我慢慢走會發現什麼嗎？」', btn: '蝸牛出發！' }
      ] },
      { name: '出任務', steps: [
        { type: 'timer', role: 'both', title: '蝸牛一分鐘', say: '按下開始，嚮導和小旅人一起用最慢的速度走一分鐘。誰走最慢，誰就贏！', seconds: 60, tip: '安全第一：選一段沒有車的路。大人也要一起慢慢走。', calm: 2 },
        { type: 'hunt', role: 'kid', id: 'slow', title: '慢慢走才看到的東西', say: '剛剛慢慢走的時候，有沒有看到平常沒注意的東西？拍下來給火龍看。', n: 2, calm: 3 },
        { type: 'record', role: 'kid', title: '告訴火龍', line: '火龍，慢慢來也可以很厲害。', say: '按住麥克風，對火龍說這句話。', calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'kid', q: '請小旅人說一說：慢慢走的時候，他發現了什麼平常沒注意到的東西？', ph: '例如：牆角有一朵小黃花，還有螞蟻在搬東西' }, questions: ['慢慢走的時候，身體有什麼感覺？', '什麼時候我們也可以慢下來？'] },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },

  /* ---------- 苔石原：社會覺察（小巨人） ---------- */
  {
    id: 'E03', zone: 'moss', creature: 'giant', title: '表情偵探', minutes: 8,
    where: '商店街、公車站的海報和招牌', link: '預習第二章：看見別人的心情',
    thanks: '你們好會看表情！下次有人不開心，我也想試著看出來。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '小巨人寄來一封用石頭壓著的信：「我常常不知道別人在想什麼，所以不敢靠近。你們可以當表情偵探，幫我找找不同心情的臉嗎？」', tip: '請拍海報、招牌、繪本或玩偶上的臉，不要拍路人。這也是教孩子尊重別人的好機會。', btn: '偵探出動！' }
      ] },
      { name: '出任務', steps: [
        { type: 'hunt', role: 'kid', id: 'faces', title: '找三張臉', say: '在海報、招牌或玩偶上找三張臉，拍下來，再猜猜他們是什麼心情。', n: 3, tag: true, tip: '只拍海報和物品上的臉，不拍路上的人。', calm: 3 },
        { type: 'choice', role: 'kid', id: 'clue', title: '你是怎麼看出來的？', say: '剛剛你最常用哪裡猜心情？', options: [
          { t: '眼睛', reply: '眼睛會說話！我要記住。' },
          { t: '嘴巴', reply: '嘴巴往上、往下，心情就不一樣。' },
          { t: '眉毛', reply: '眉毛皺起來，好像在生氣或擔心。' },
          { t: '身體動作', reply: '原來手和肩膀也會告訴我們心情。' }
        ], calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'guide', q: '你觀察到孩子是從哪裡看出別人心情的？眼睛、嘴巴，還是動作？有沒有哪一句話讓你驚訝？', ph: '例如：他說眉毛皺起來的人應該是在擔心' }, questions: ['你覺得哪一張臉最難猜？為什麼？', '如果是那張臉的人站在你旁邊，你可以做什麼？'], tip: '孩子猜錯沒關係，重點是他願意去看別人的感覺。' },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },
  {
    id: 'E04', zone: 'moss', creature: 'giant', title: '找找「一起」', minutes: 7,
    where: '公園、市場、廟口', link: '預習第二章：看見別人的心情',
    thanks: '原來大家都在「一起」做事。我也想試試看找人一起。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '小巨人的信：「我總是一個人。你們可以幫我看看，大家都是怎麼『一起』的嗎？」', btn: '我們去找' }
      ] },
      { name: '出任務', steps: [
        { type: 'count', role: 'kid', id: 'tog', title: '數一數「一起」', say: '看到兩個人以上在一起做事，例如一起走路、一起聊天、一起買東西，就按一下。', target: 5, unit: '組', calm: 2 },
        { type: 'choice', role: 'kid', id: 'alone', title: '小巨人問你', say: '如果你看到一個人站在旁邊，沒有人跟他玩，你覺得他的心情是？', options: [
          { t: '難過', reply: '對……我常常就是這樣。' },
          { t: '害怕', reply: '有時候我是怕別人不喜歡我。' },
          { t: '沒關係', reply: '也有可能喔，有些人喜歡自己一個人。' },
          { t: '不知道', reply: '不知道也沒關係，可以去問問他。' }
        ], calm: 3 },
        { type: 'record', role: 'kid', title: '對小巨人說', line: '小巨人，我看見你了，要不要一起玩？', say: '按住麥克風，對小巨人說這句話。', calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'guide', q: '孩子說到「一個人」的經驗時，他的心情是什麼？他想怎麼對待一個人的同學？', ph: '例如：他說以前下課沒人陪很難過，以後想找落單的同學玩' }, questions: ['你有沒有一個人、沒人陪的時候？那時候感覺怎樣？', '下次看到一個人的同學，你想怎麼做？'], tip: '如果孩子說到被排擠的經驗，先聽完、說「謝謝你告訴我」，有需要可以找社工老師聊聊。' },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },

  /* ---------- 迷霧之丘：自我覺察（迷霧幽靈） ---------- */
  {
    id: 'E05', zone: 'mist', creature: 'ghost', title: '五種聲音', minutes: 5,
    where: '任何可以安全站著的地方', link: '預習第三章：說出自己的感覺',
    thanks: '聽到這麼多聲音，霧好像變薄了。謝謝你們陪我聽。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '迷霧幽靈的信飄過來：「霧好大，我看不清楚，好害怕。可是我聽得到聲音！你們可以幫我聽聽看，身邊有哪些聲音嗎？」', btn: '一起來聽' }
      ] },
      { name: '出任務', steps: [
        { type: 'count', role: 'kid', id: 'snd', title: '閉上眼睛聽', say: '站好、閉上眼睛（大人看著）。每聽到一種不一樣的聲音，就按一下。', target: 5, unit: '種', tip: '大人睜著眼睛注意安全，孩子才可以放心閉眼。', calm: 2 },
        { type: 'choice', role: 'kid', id: 'fav', title: '最舒服的聲音', say: '剛剛哪一種聲音讓你最舒服？', options: [
          { t: '風聲', reply: '風是我的好朋友！' },
          { t: '鳥叫', reply: '小鳥唱歌，我的心也跟著跳舞。' },
          { t: '人說話', reply: '聽到有人在旁邊，我就不怕了。' },
          { t: '車子聲', reply: '轟轟的，好像在告訴我世界在動。' },
          { t: '其他', reply: '是什麼聲音呢？跟嚮導說說看！' }
        ], calm: 3 },
        { type: 'choice', role: 'kid', id: 'bodyfeel', title: '身體的感覺', say: '聽完聲音，你的身體覺得怎麼樣？', options: [
          { t: '鬆鬆的', reply: '鬆鬆的真好，霧又散了一點。' },
          { t: '暖暖的', reply: '暖暖的，我也感覺到了。' },
          { t: '還是緊緊的', reply: '沒關係，緊緊的也是一種感覺，謝謝你說出來。' }
        ], calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'kid', q: '請小旅人說一說：哪一個聲音讓他最安心？下次心裡霧霧的時候，他想聽什麼？', ph: '例如：風吹樹葉的聲音，聽了肚子就不緊了' }, questions: ['什麼時候你會覺得心裡霧霧的？', '那時候聽聽聲音，會不會有幫助？'] },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },
  {
    id: 'E06', zone: 'mist', creature: 'ghost', title: '心情天氣播報', minutes: 6,
    where: '放學路上、公園長椅', link: '預習第三章：說出自己的感覺',
    thanks: '原來心情也有天氣！我今天是陰轉晴。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '迷霧幽靈的信：「我不知道自己是什麼心情，只覺得霧霧的。你們可以當氣象主播，播報一下自己的心情天氣嗎？」', btn: '開始播報' }
      ] },
      { name: '出任務', steps: [
        { type: 'hunt', role: 'kid', id: 'sky', title: '拍今天的天空', say: '抬頭拍一張天空。今天的天空，像哪一種心情？', n: 1, tag: true, calm: 2 },
        { type: 'choice', role: 'kid', id: 'wx', title: '我的心情天氣', say: '你現在心裡的天氣是？', options: [
          { t: '☀️ 晴天', reply: '晴天！我也想曬曬太陽。' },
          { t: '⛅ 多雲', reply: '有一點雲，也有一點太陽。' },
          { t: '🌧️ 下雨', reply: '下雨了嗎？我陪你撐傘。' },
          { t: '⛈️ 打雷', reply: '打雷好可怕，謝謝你告訴我。' },
          { t: '🌫️ 起霧', reply: '跟我一樣！我們一起等霧散。' }
        ], calm: 3 },
        { type: 'record', role: 'kid', title: '心情氣象播報', line: '各位觀眾，我今天的心情天氣是……，因為……', say: '當一次氣象主播，按住麥克風播報你的心情天氣。', free: true, calm: 4 },
        { type: 'record', role: 'guide', id: 'guideWx', title: '換嚮導播報', line: '我今天的心情天氣是……，因為……', say: '大人也播報一次自己的心情天氣。孩子看到大人也會說，下次更敢說。', free: true }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'kid', q: '孩子心情下雨或打雷的時候，希望你怎麼陪他？照他的話原樣記下來，下次就照著做。', ph: '例如：打雷的時候抱我，不要一直問我怎麼了' }, questions: ['下雨或打雷的時候，你希望我怎麼陪你？'], tip: '這一題很重要，記下孩子的答案，下次他心情下雨時就照著做。' },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },

  /* ---------- 藤結林：人際技巧（委屈藤藤） ---------- */
  {
    id: 'E07', zone: 'vine', creature: 'vine', title: '微笑郵差', minutes: 8,
    where: '早餐店、便利商店、社區警衛室', link: '人際技巧：主動打招呼',
    thanks: '你們送出好多微笑！我身上的結鬆了一個，明天我也要跟小藤說早安。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '委屈藤藤的信：「我跟小藤吵架以後，好難過，連跟別人打招呼都不敢了。你們可以先練習，再示範給我看嗎？」', btn: '先來練習' }
      ] },
      { name: '出任務', steps: [
        { type: 'choice', role: 'kid', id: 'greet', title: '選一句招呼', say: '你想用哪一句跟別人打招呼？', options: [
          { t: '你好！', reply: '簡單又好聽！' },
          { t: '早安！', reply: '早安，聽起來好有精神。' },
          { t: '謝謝你！', reply: '謝謝是魔法的話。' },
          { t: '揮揮手', reply: '不用說話也可以，揮手也很棒！' }
        ] },
        { type: 'task', role: 'both', title: '先跟嚮導練習', do: '小旅人先對嚮導練習一次：看著眼睛、微笑、說出剛剛選的招呼。再換嚮導對小旅人打招呼。', guideSay: '被打招呼的時候，你的感覺怎麼樣？', btn: '練習好了', calm: 1 },
        { type: 'task', role: 'both', title: '送出一個微笑', do: '對一位認識的鄰居、店員或警衛伯伯打招呼。嚮導在旁邊陪著。', guideSay: '他有回應你嗎？你的感覺是什麼？', tip: '對方沒有回應也沒關係，可以說：「他可能在忙，你還是很勇敢地說了。」只對認識或在工作中的人打招呼。', calm: 3 },
        { type: 'selfie', role: 'both', id: 'smile', title: '勇敢的笑臉', say: '拍一張打完招呼後的合照。', after: '小旅人，選一個現在的心情貼上去。', calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'guide', q: '打招呼之前和之後，孩子的表情或身體有什麼變化？你看到他哪裡很勇敢？', ph: '例如：一開始躲在我後面，說完早安以後自己笑了' }, questions: ['說出招呼之前，心裡有什麼感覺？', '說完以後呢？'] },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },
  {
    id: 'E08', zone: 'vine', creature: 'vine', title: '一起完成一件事', minutes: 10,
    where: '家門口、公園、社區', link: '人際技巧：合作',
    thanks: '原來先說好誰做什麼，就不會吵架了！我要去找小藤試試看。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '委屈藤藤的信：「我跟小藤每次一起做事，都覺得牠不聽我說。你們可以示範怎麼『一起』做一件事嗎？」', btn: '一起來' }
      ] },
      { name: '出任務', steps: [
        { type: 'choice', role: 'kid', id: 'job', title: '選一件事', say: '你們想一起做哪一件事？', options: [
          { t: '撿三片垃圾', reply: '讓這裡變乾淨，大家都會開心！' },
          { t: '幫植物澆水', reply: '植物也會說謝謝喔。' },
          { t: '一起提東西回家', reply: '一人一邊，就不重了！' },
          { t: '一起疊一座石頭塔', reply: '小心不要倒喔，倒了也可以一起重來。' }
        ] },
        { type: 'task', role: 'both', title: '開始合作', do: '一起完成剛剛選的事。要先說好：誰做哪一部分？', guideSay: '我們要怎麼分工？你想做哪一部分？', tip: '讓孩子當一次決定分工的人。過程中意見不同很正常，可以說「我們都想做好，怎麼辦？」', calm: 3 },
        { type: 'selfie', role: 'both', id: 'team', title: '合作完成照', say: '拍一張你們跟成果的合照。', after: '小旅人，選一個現在的心情貼上去。', calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'guide', q: '意見不一樣的時候，孩子用了什麼方法？他有沒有先聽你說完？', ph: '例如：他說「那你提左邊、我提右邊」，自己想出分工' }, questions: ['一起做和一個人做，哪裡不一樣？', '剛剛有沒有意見不一樣的時候？我們怎麼解決的？'] },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },

  /* ---------- 岔路門：負責任決策（緊張貓頭鷹） ---------- */
  {
    id: 'E09', zone: 'cross', creature: 'keeper', title: '路口小隊長', minutes: 8,
    where: '巷口、公園岔路（大人陪同）', link: '負責任決策：想一想再選',
    thanks: '原來選路的時候可以先想一想原因，我的頭不用再轉一百圈了。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '緊張貓頭鷹的信：「岔路好多，我好緊張，怕選錯。小旅人，你可以當小隊長，教我怎麼選嗎？」', tip: '這一封要在安全的路口做，大人負責最後確認安全。', btn: '小隊長上任！' }
      ] },
      { name: '出任務', steps: [
        { type: 'hunt', role: 'kid', id: 'safe', title: '找三個要小心的地方', say: '走一小段路，找出三個要小心的地方，例如車子出入口、水溝蓋、斜坡，拍下來。', n: 3, calm: 2 },
        { type: 'choice', role: 'kid', id: 'way', title: '到了路口', say: '小隊長，往哪邊走？', options: [
          { t: '左邊', reply: '左邊！為什麼選這邊呢？說給嚮導聽。' },
          { t: '右邊', reply: '右邊！你是看到什麼才選的？' },
          { t: '直直走', reply: '直直走！你覺得會遇到什麼？' }
        ], calm: 3 },
        { type: 'task', role: 'both', title: '跟著小隊長走', do: '照小隊長選的方向走一分鐘，再停下來看看。', guideSay: '你剛剛為什麼選這條？走過來以後，跟你想的一樣嗎？', tip: '不管結果好不好，都稱讚他「有想過原因再選」。', calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'guide', q: '孩子選路的時候說了什麼原因？走過去發現跟想的不一樣時，他的反應是什麼？', ph: '例如：他選右邊，因為有人行道比較安全' }, questions: ['當小隊長的感覺怎樣？', '選錯路的時候，我們可以怎麼辦？'] },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  },
  {
    id: 'E10', zone: 'cross', creature: 'keeper', title: '二選一的魔法', minutes: 6,
    where: '在哪裡都可以', link: '負責任決策：選了一個，也放下一個',
    thanks: '選擇好難，可是你們教我：選了就好好享受，放下的也沒關係。',
    stages: [
      { name: '風信', steps: [
        { type: 'story', role: 'guide', say: '緊張貓頭鷹的信：「我想吃點心，也想去盪鞦韆，可是時間只夠一個。好難選，我的頭又開始轉了……」', btn: '我們幫你想' }
      ] },
      { name: '出任務', steps: [
        { type: 'choice', role: 'kid', id: 'pick', title: '如果是你', say: '如果今天只能選一個，你選哪一個？', options: [
          { t: '吃點心', reply: '吃點心！那盪鞦韆就留到下次。' },
          { t: '盪鞦韆', reply: '盪鞦韆！點心可以晚一點再吃。' },
          { t: '想到別的辦法', reply: '哇，第三個辦法！說給嚮導聽聽看。' }
        ], calm: 2 },
        { type: 'choice', role: 'kid', id: 'feel', title: '放下的那一個', say: '沒選到的那一個，你覺得怎樣？', options: [
          { t: '有一點可惜', reply: '可惜是正常的，我也會。' },
          { t: '沒關係', reply: '你好會放下，好厲害。' },
          { t: '下次再做', reply: '對！下次再做就好了。' }
        ], calm: 3 },
        { type: 'record', role: 'kid', title: '說出你的決定', line: '我選……，因為……', say: '按住麥克風，說出你的選擇和原因。', free: true, calm: 4 }
      ] },
      { name: '回聲', steps: [
        { type: 'ask', role: 'guide', note: { by: 'kid', q: '今天真的二選一，孩子選了什麼、放下了什麼？請他說說對放下的那一個有什麼感覺。', ph: '例如：先洗澡再看卡通，他說卡通明天再看也沒關係' }, questions: ['今天真的有要二選一的事嗎？我們來選選看。'], tip: '把練習接到真實生活：例如「先寫功課還是先洗澡」。讓孩子選，大人尊重他的選擇。' },
        { type: 'mood', role: 'kid', say: '小旅人，現在的心情是哪一個？' }
      ] }
    ]
  }
];
