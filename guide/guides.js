/* 教學內容都在這一個檔案。平台改版時改這裡，不用動引擎。
   一步的寫法：{ kind: click|info|wait|type|select, say: 提示, why: 情境（選填）, target: 怎麼找到畫面上的元素, until: 做完之後畫面該變成怎樣, route: 這一步可以直接從哪個網址開始 }
   target 的鍵：b 按鈕文字、a 連結文字、h 標題、i 輸入框、t 任何文字、s CSS 選擇器；值是正規表示式。nth 第幾個、main 只找主要內容區。 */
(function () {
  var CLS = '/students?class=cls_5a', GRP = CLS + '&view=groups', CRS = '/course?id=crs_5a_science&unit=unt_plant';
  var ENTER = { b: '^(進入課堂|回到今天這一堂)$' }, COLLECT = { b: '^開始收學生的回答' }, CARD = { b: '^\\d+ 示範\\S+ .{4,}' };
  var live = { kind: 'click', say: '按「開始收學生的回答」', target: COLLECT, until: { has: { b: '^照座號$' } } };
  var someWork = { kind: 'wait', say: '學生的回答正在一筆一筆進來', waiting: '等前幾位學生交上來…', until: { count: { of: CARD, min: 3 } }, timeout: 40000 };
  var G = {};

  /* ───── 課前準備 ───── */
  G.tour = { title: '第一次來，先認識畫面', cat: 'before', min: 1, ask: ['認識', '導覽', '首頁', '功能在哪', '新手', '第一次'], where: ['/home'], next: 'roster',
    done: '五個區域都走過一遍了：首頁、班級、課程與備課、學習歷程、學習分析。',
    steps: [
      { route: '/home', kind: 'info', say: '這是首頁。上次上到哪、你的課程都在這裡。', target: { h: '^我的課程$' } },
      { kind: 'click', say: '按左邊的「班級」', why: '學生名單和分組放在這裡。', target: { a: '^班級$' }, until: { url: '^/students' } },
      { kind: 'click', say: '按「課程與備課」', why: '單元、學習目標、教材、任務都在這裡準備。', target: { a: '^課程與備課$' }, until: { url: '^/courses' } },
      { kind: 'click', say: '按「學習歷程」', why: '學生上課交過的東西，課後在這裡看。', target: { a: '^學習歷程$' }, until: { url: '^/learning' } },
      { kind: 'click', say: '按「學習分析」', why: '全班的統計與學習目標達成在這裡。', target: { a: '^學習分析$' }, until: { url: 'tab=dashboard' } },
      { kind: 'click', say: '按右上角的「AI 助手」', why: '每一頁都可以叫出 AI 教學助理。', target: { b: '^AI 助手$' }, until: { has: { h: '^AI 教學助理$' } } },
      { kind: 'info', say: 'AI 教學助理會開在右邊，不會蓋住你正在看的畫面。', target: { h: '^AI 教學助理$' } },
    ] };

  G.roster = { title: '怎麼看班級和學生？', cat: 'before', min: 1, ask: ['名冊', '學生名單', '班級', '座號', '找學生'], where: ['/students'], next: 'grouping', path: 'roster',
    steps: [
      { route: '/students', kind: 'click', say: '點「五年甲班」', target: { b: '^五年甲班' }, until: { url: 'class=cls_5a' } },
      { kind: 'info', say: '這裡可以用座號或姓名找學生。', target: { i: '找座號或姓名' } },
      { kind: 'click', say: '點 3 號', target: { b: '^3$', main: true }, until: { url: 'student=' } },
      { kind: 'info', say: '這是 3 號的學生頁。可以直接跳到他的學習歷程。', target: { a: '^看他的學習歷程$' } },
      { kind: 'info', say: '在不在班、影音授權、要不要納入研究，都在這裡改，一改就存。', target: { b: '^不授權$' } },
    ] };

  G.grouping = { title: '怎麼幫學生分組？', cat: 'before', min: 1, ask: ['分組', '隨機分組', '手動分組', '分成幾組', '小組'], where: ['/students'], next: 'change-leader', path: 'grouping',
    done: '分好就自動存了，之後每一堂課都用這份分組。',
    steps: [
      { route: CLS, kind: 'click', say: '按「分組」', target: { b: '^分組$' }, until: { has: { h: '^分組$' } } },
      { kind: 'info', say: '先用＋、− 決定要分成幾組。', target: { b: '^＋$' } },
      { kind: 'click', say: '按「隨機分組」', why: '想自己排，就按旁邊的「手動分組」。', target: { b: '^(隨機分組|重新隨機分)$' }, until: { has: { h: '^第 1 組$' } } },
      { kind: 'info', say: '分好了。一組一張卡，數字是座號。', target: { h: '^第 1 組$' } },
      { kind: 'info', say: '按錯了可以「復原」。', target: { b: '^復原$' } },
    ] };

  G['change-leader'] = { title: '怎麼指定或更換組長？', cat: 'before', min: 1, ask: ['組長', '換組長', '指定組長', '更換組長'], where: ['/students'], next: 'move-student', path: 'change-leader',
    steps: [
      { route: GRP, kind: 'click', say: '先分好組', target: { b: '^(隨機分組|重新隨機分)$' }, until: { has: { h: '^第 1 組$' } } },
      { kind: 'click', say: '點第 1 組裡的一位學生', target: { b: '^\\d+$', main: true, nth: 0 }, until: { has: { b: '^設為組長$' } } },
      { kind: 'click', say: '按「設為組長」', target: { b: '^設為組長$' }, until: { gone: { b: '^設為組長$' } } },
      { kind: 'info', say: '組長會排在這一組的最前面。要換人，再點另一位、按一次就好。', target: { h: '^第 1 組$' } },
    ] };

  G['move-student'] = { title: '怎麼把學生換到別組？', cat: 'before', min: 1, ask: ['換組', '移動學生', '搬到別組', '調整分組'], where: ['/students'], next: 'pick-course', path: 'move-student',
    steps: [
      { route: GRP, kind: 'click', say: '先分好組', target: { b: '^(隨機分組|重新隨機分)$' }, until: { has: { h: '^第 1 組$' } } },
      { kind: 'click', say: '點要搬的學生', target: { b: '^\\d+$', main: true, nth: 0 }, until: { has: { b: '^把選的 1 位移到這一組$' } } },
      { kind: 'click', say: '到要去的那一組，按「把選的 1 位移到這一組」', target: { b: '^把選的 1 位移到這一組$', last: true }, until: { gone: { b: '^把選的 1 位移到這一組$' } } },
      { kind: 'info', say: '搬好了。也可以按住學生直接拖過去。', target: { b: '^復原$' } },
    ] };

  G['pick-course'] = { title: '怎麼找到課程和單元？', cat: 'before', min: 1, ask: ['課程', '單元', '備課', '選課', '切換單元'], where: ['/courses', '/course'], next: 'goals', path: 'course',
    steps: [
      { route: '/courses', kind: 'click', say: '按「進入課程」', why: '一個班一區，底下是這個班的課。', target: { a: '^進入課程$', nth: 0 }, until: { url: '^/course\\?' } },
      { kind: 'click', say: '點單元「植物的構造」', minWidth: 1241, target: { b: '^植物的構造' }, until: { url: 'unit=unt_plant' } },
      { route: CRS, kind: 'info', say: '這是「植物的構造」單元。由上到下：學習目標、教材與資源、本節課準備、歷次教學。', target: { h: '^學習目標$' } },
      { kind: 'info', say: '準備好就從這裡「開始上課」。', target: { b: '^開始上課$' } },
    ] };

  G.goals = { title: '怎麼寫學習目標？', cat: 'before', min: 1, ask: ['學習目標', '目標', '編輯目標'], where: ['/course'], next: 'materials', path: 'goals',
    done: '課後的「學習目標達成」就是對照這裡寫的目標。',
    steps: [
      { route: CRS, kind: 'click', say: '按學習目標旁的「編輯」', target: { b: '^編輯$' }, until: { has: { b: '^儲存$' } } },
      { kind: 'type', say: '改寫這條目標，一行一條', why: '有改動，「儲存」才按得下去。', target: { s: 'textarea' }, value: '能說出葉子扁平的原因' },
      { kind: 'click', say: '按「儲存」', target: { b: '^儲存$' }, until: { gone: { b: '^儲存$' } } },
      { kind: 'info', say: '存好了。想再改，隨時按「編輯」。', target: { h: '^學習目標$' } },
    ] };

  G.materials = { title: '怎麼上傳教材？', cat: 'before', min: 1, ask: ['教材', '上傳', '簡報', '學習單', '檔案'], where: ['/course'], next: 'tasks', path: 'materials',
    steps: [
      { route: CRS, kind: 'click', say: '按「＋ 新增教材」', target: { b: '^＋ 新增教材$' }, until: { url: 'tab=materials' } },
      { kind: 'info', say: '先選這份教材要放在哪：這一節課、這個單元，或整門課共用。', target: { s: 'main select', nth: 0 } },
      { kind: 'info', say: '再按「從電腦選檔案上傳」。這裡是模擬環境，不會真的上傳。', target: { b: '^從電腦選檔案上傳$' } },
      { kind: 'click', say: '按「← 回到備課」', target: { b: '^← 回到備課$' }, until: { url: 'tab=goals' } },
    ] };

  G.tasks = { title: '怎麼安排題目與任務？', cat: 'before', min: 1, ask: ['題目', '任務', '臨時任務', '學習任務', '出題'], where: ['/course'], next: 'ai-guide', path: 'tasks',
    steps: [
      { route: CRS, kind: 'click', say: '在本節課準備，按「學習任務」', target: { b: '^學習任務' }, until: { url: 'tab=tasks' } },
      { kind: 'info', say: '學生 APP 本來就有的題目會列在這裡。', target: { h: '^學生 APP 的大題$' } },
      { kind: 'click', say: '想臨時加一題，按「新增臨時任務」', target: { b: '^新增臨時任務$' }, until: { has: { i: '任務 1 的名稱' } } },
      { kind: 'type', say: '幫任務取個名字', target: { i: '任務 1 的名稱' }, value: '畫出葉脈' },
      { kind: 'info', say: '寫好按「儲存任務」，學生掃 QR 進來就看得到。', target: { b: '^儲存任務$' } },
    ] };

  G['ai-guide'] = { title: '怎麼設定 AI 引導？', cat: 'ai', min: 1, ask: ['AI 引導', '設定 AI', '小幫手', '提示詞', '評分', 'AI 怎麼回答'], where: ['/course'], next: 'prep-check', path: 'ai-guide',
    done: 'AI 引導改了就自動儲存，整門課每一堂都用同一份。',
    steps: [
      { route: CRS, kind: 'click', say: '在本節課準備，按「AI 引導」', target: { b: '^AI 引導' }, until: { url: 'tab=guide' } },
      { kind: 'info', say: '不想一格一格改，可以先「選範本」。', target: { b: '^選範本$' } },
      { kind: 'click', say: '第 1 步：選學生的年齡層', why: 'AI 會照這個調整說話方式。', target: { b: '^國小高年級$' }, until: {} },
      { kind: 'info', say: '第 2 步：要不要讓 AI 給作品建議或參考分數。預設是關的。', target: { h: '第 2 步' } },
      { kind: 'info', say: '往下還有八格可以勾選的句子，每一格都已經先勾好，不改也能用。', target: { h: '第 3 步' } },
    ] };

  G['prep-check'] = { title: '上課前怎麼確認都準備好了？', cat: 'before', min: 1, ask: ['課堂準備', '準備上課', '上課前', '檢查'], where: ['/home'], next: 'start-class', path: 'prep',
    steps: [
      { route: '/home', kind: 'click', say: '在首頁按「準備上課」', target: { b: '^準備上課' }, until: { has: ENTER } },
      { kind: 'info', say: '這裡列出這一堂的教材、任務、分組。缺什麼可以直接點進去補。', target: { a: '^整理教材$' } },
      { kind: 'info', say: '還沒分組的話，按這裡當場分。', target: { b: '^(現在分組|調整分組)$' } },
      { kind: 'info', say: '都好了，就從這顆按鈕進課堂。', target: ENTER },
    ] };

  /* ───── 課堂教學 ───── */
  G['start-class'] = { title: '怎麼開始上課？', cat: 'during', min: 1, ask: ['開始上課', '上課', '進入課堂', '開課'], where: ['/home', '/teach'], next: 'qr-code', path: 'start-class',
    steps: [
      { route: '/home', kind: 'click', say: '在首頁按「準備上課」', target: { b: '^準備上課' }, until: { has: ENTER } },
      { kind: 'click', say: '按「進入課堂」', target: ENTER, until: { url: '^/teach' } },
      { kind: 'info', say: '這就是上課的畫面。課堂流程有三步：開始上課、教師導學、學習摘要。', target: { b: '^1 ?開始上課$' } },
      { kind: 'info', say: '學生用 APP 掃這個 QR，或輸入六位數加入碼。', why: '這是模擬的加入碼，掃了不會連到任何地方。', target: { t: '^482 917$' } },
    ] };

  G['qr-code'] = { title: '怎麼讓學生加入？', cat: 'during', min: 1, ask: ['QR', 'QR Code', '加入', '學生加入', '加入碼', '掃碼'], where: ['/teach'], next: 'collect', path: 'qr-code',
    steps: [
      { route: '/teach', kind: 'info', say: '把這個 QR 投到大螢幕，學生打開 APP 掃它。', target: { t: '^482 917$' } },
      { kind: 'wait', say: '學生正在陸續加入', why: '加入的座號會亮起來。', waiting: '等學生加入…', target: { t: '^已加入$' }, until: { text: '已加入 ?([6-9]|[12]\\d) ?／', textIn: 'body' }, timeout: 30000 },
      { kind: 'info', say: '點任何一個座號，可以看是誰、把選錯座號的學生移除。', target: { b: '^3 示範三$' } },
      { kind: 'click', say: '人到得差不多了，按「開始收學生的回答」', target: COLLECT, until: { has: { b: '^照座號$' } } },
    ] };

  G.collect = { title: '怎麼收學生的回答？', cat: 'during', min: 1, ask: ['收回答', '收作業', '學習任務', '發布任務', '收件'], where: ['/teach'], next: 'student-submissions', path: 'collect',
    steps: [
      Object.assign({ route: '/teach' }, live), someWork,
      { kind: 'info', say: '每一題收到幾位，左邊一直在更新。', target: { b: '^1 ?葉子為什麼' } },
      { kind: 'click', say: '按「照組別」', why: '同一組的回答排在一起，方便帶討論。', target: { b: '^照組別$' }, until: {} },
      { kind: 'click', say: '點第 2 題「拍一片葉子」', why: '換一題看，學生那邊不受影響。', target: { b: '^2 ?拍一片葉子' }, until: {} },
    ] };

  G['student-submissions'] = { title: '怎麼看學生答案？', cat: 'during', min: 1, ask: ['學生答案', '看答案', '學生作品', '作品牆', '照片', '放大'], where: ['/teach'], next: 'progress', path: 'student-submissions',
    steps: [
      Object.assign({ route: '/teach' }, live), someWork,
      { kind: 'click', say: '點任何一位學生的回答', target: Object.assign({ nth: 0 }, CARD), until: { has: { b: '^關閉全螢幕$' } } },
      { kind: 'click', say: '按「下一件」', why: '放大之後可以一件一件翻。', target: { b: '^下一件$' }, until: {} },
      { kind: 'click', say: '按「關閉全螢幕」', target: { b: '^關閉全螢幕$' }, until: { gone: { b: '^關閉全螢幕$' } } },
    ] };

  G.progress = { title: '怎麼知道誰還沒交？', cat: 'during', min: 1, ask: ['誰沒交', '進度', '進度牆', '繳交進度', '還沒交'], where: ['/teach'], next: 'projection', path: 'progress',
    steps: [
      Object.assign({ route: '/teach' }, live),
      { kind: 'click', say: '教學工具裡，按「進度牆」', target: { b: '^進度牆$' }, until: { has: { h: '^進度牆$' } } },
      { kind: 'info', say: '一位學生一列、一題一欄，格子裡是收到幾件。', why: '沒收到不表示沒做，可能還在寫或網路慢。', target: { h: '^進度牆$' } },
      { kind: 'click', say: '按「回到課堂」', target: { b: '^回到課堂$' }, until: { gone: { h: '^進度牆$' } } },
    ] };

  G.projection = { title: '怎麼投影給全班看？', cat: 'during', min: 1, ask: ['投影', '展示作品', '大螢幕', '全班看'], where: ['/teach'], next: 'insight', path: 'projection',
    done: '投影只顯示座號，不顯示學生姓名。',
    steps: [
      Object.assign({ route: '/teach' }, live), someWork,
      { kind: 'click', say: '教學工具裡，按「投影」', target: { b: '^投影$' }, until: { has: { b: '^結束投影$' } } },
      { kind: 'info', say: '投影畫面只有座號，沒有姓名。', target: { b: '^\\d+ 號 ', nth: 0 } },
      { kind: 'click', say: '按「下一題」', target: { b: '^下一題$' }, until: {} },
      { kind: 'click', say: '按「結束投影」', target: { b: '^結束投影$' }, until: { gone: { b: '^結束投影$' } } },
    ] };

  G['end-class'] = { title: '怎麼結束這堂課？', cat: 'during', min: 1, ask: ['結束', '下課', '結束課堂', '學習摘要'], where: ['/teach'], next: 'learning-wall', path: 'end-class',
    done: '結束之後 QR 就失效，學生已經交的東西都留著。',
    steps: [
      Object.assign({ route: '/teach' }, live),
      { kind: 'click', say: '課堂流程按「學習摘要」', target: { b: '學習摘要$' }, until: { has: { h: '^這堂課到目前為止$' } } },
      { kind: 'info', say: '下課前看一眼：每一題收到幾位。', target: { h: '^每一題收到幾位$' } },
      { kind: 'click', say: '按右上角的「結束這堂課」', target: { b: '^結束這堂課$' }, until: { has: { h: '^結束這堂課？$' } } },
      { kind: 'click', say: '再按一次「結束這堂課」確認', target: { a: '^結束這堂課$' }, until: { url: '^/course' } },
    ] };

  /* ───── AI 教學協作 ───── */
  G.insight = { title: '怎麼用教師洞察？', cat: 'ai', min: 1, ask: ['教師洞察', '洞察', '盲點', '學生卡在哪', 'AI 分析'], where: ['/teach'], next: 'assistant', path: 'insight',
    done: '洞察是 AI 的初步判讀。底下附的是學生的原句，要不要採用由你決定。',
    steps: [
      Object.assign({ route: '/teach' }, live), someWork,
      { kind: 'info', say: '右邊是 AI 面板：教師洞察、詢問 AI、筆記。', ensure: { need: { b: '^教師洞察$', inView: true }, click: { b: '^AI 助理' } }, target: { b: '^教師洞察$' } },
      { kind: 'click', say: '先勾「我已確認，同意…」', why: '送 AI 之前都會先請你確認。送出去的只有座號代碼，沒有姓名。', ensure: { need: { b: '^教師洞察$', inView: true }, click: { b: '^AI 助理' } }, skipIf: { has: { b: '^關掉$' } }, target: { s: 'input[type=checkbox]', last: true }, until: {} },
      { kind: 'click', say: '按「開啟」，讓 AI 開始整理學生的回答', why: '這裡是模擬的結果，不會真的呼叫 AI。', ensure: { need: { b: '^教師洞察$', inView: true }, click: { b: '^AI 助理' } }, skipIf: { has: { b: '^關掉$' } }, target: { b: '^開啟$' }, until: { gone: { b: '^開啟$' } }, timeout: 15000 },
      { kind: 'info', say: '每一則洞察都標著「AI 判讀」，下面是學生的原句。', target: { b: '^(關掉|整堂課)$' }, hold: 4200 },
      { kind: 'click', say: '想追問，切到「詢問 AI」', target: { b: '^詢問 AI$' }, until: {} },
    ] };

  G.assistant = { title: '怎麼問 AI 教學助理？', cat: 'ai', min: 1, ask: ['AI 助手', 'AI 助理', '問 AI', '教學建議', '下一堂課'], where: ['/home', '/learning', '/students', '/courses'], next: 'learning-wall', path: 'assistant',
    steps: [
      { route: '/home', kind: 'click', say: '按右上角的「AI 助手」', target: { b: '^AI 助手$' }, until: { has: { h: '^AI 教學助理$' } } },
      { kind: 'info', say: '先選要看哪一班、哪個單元。', target: { s: 'aside select, [role=complementary] select, [class*=nspector] select', nth: 0 } },
      { kind: 'info', say: '可以直接按常用問題，或自己打字。', target: { b: '^如何安排下一堂課？$' } },
      { kind: 'info', say: '送出前會先請你確認一次。學生在送出的內容裡只有代碼，沒有姓名。', why: '模擬環境不會真的呼叫 AI。', target: { b: '^送出$' } },
      { kind: 'click', say: '「課後探究」的對話會保存，之後可以接著問。', target: { b: '^課後探究' }, until: {} },
    ] };

  /* ───── 課後回顧 ───── */
  G['learning-wall'] = { title: '怎麼看學生的學習歷程？', cat: 'after', min: 1, ask: ['學習歷程', '作品牆', '課後', '學生交的東西', 'AI 對話', '多版本'], where: ['/learning'], next: 'homework', path: 'learning',
    steps: [
      { route: '/learning', kind: 'info', say: '先選班級、課程、哪一堂。', target: { s: 'main select', nth: 0 } },
      { kind: 'info', say: '這是那一堂的作品牆，跟上課時看到的一樣。', target: { b: '^作品牆$' } },
      { kind: 'click', say: '按「AI 對話」', why: '學生問了 AI 什麼、AI 怎麼回。', target: { b: '^AI 對話$' }, until: { url: 'tab=chats' } },
      { kind: 'click', say: '按「多版本」', why: '同一題改了幾次，前後並排。', target: { b: '^多版本$' }, until: { url: 'tab=drafts' } },
      { kind: 'click', say: '按「學生歷程」', why: '選一位學生，把他的紀錄串成一條線。', target: { b: '^學生歷程$' }, until: { url: 'tab=student' } },
      { kind: 'click', say: '按「時間軸」', target: { b: '^時間軸$' }, until: { url: 'tab=inclass' } },
    ] };

  G.homework = { title: '怎麼補課後作業和教學紀錄？', cat: 'after', min: 1, ask: ['課後作業', '教學筆記', '教學紀錄', '上傳作業', '下載'], where: ['/learning'], next: 'learning-analytics', path: 'homework',
    steps: [
      { route: '/learning', kind: 'click', say: '按「課後作業與教學紀錄」', target: { b: '^課後作業與教學紀錄$' }, until: { url: 'tab=homework' } },
      { kind: 'info', say: '學生課後交的作業、你寫的觀察，都收在這裡。', target: { b: '^課後作業與教學紀錄$' } },
      { kind: 'click', say: '要帶走資料，按「下載學習資料」', target: { b: '^下載學習資料$' }, until: { url: 'tab=download' } },
    ] };

  /* ───── 學習分析 ───── */
  G['learning-analytics'] = { title: '怎麼看學習分析？', cat: 'analysis', min: 1, ask: ['學習分析', '儀表板', '班級總覽', '統計', '圖表'], where: ['/learning'], next: 'goal-check', path: 'learning-analytics',
    steps: [
      { route: '/learning?tab=dashboard', kind: 'info', say: '最上面選看誰：全班、小組、個別學生。', target: { b: '^全班$' } },
      { kind: 'info', say: '班級總覽是事實數字：收到幾件、哪幾種。', target: { h: '^學習統計$' } },
      { kind: 'click', say: '按「行為分析」', why: '學生在 APP 做了幾次什麼、花多久。', target: { b: '^行為分析$', nth: 0 }, until: { url: 'tab=behaviour' } },
      { kind: 'click', say: '按「學生個別」', target: { b: '^學生個別$', nth: 0 }, until: { url: 'tab=one' } },
      { kind: 'click', say: '按「學習資料分析」', target: { b: '^學習資料分析$', nth: 0 }, until: { url: 'tab=analysis' } },
    ] };

  G['goal-check'] = { title: '怎麼知道學生有沒有達到學習目標？', cat: 'analysis', min: 1, ask: ['學習目標達成', '達成', '有沒有學會', '判讀'], where: ['/learning'], next: 'explore', path: 'goal-check',
    done: 'AI 先判、你確認。你按了「有達到／還沒有」，就以你的為準。',
    steps: [
      { route: '/learning?tab=goals', kind: 'info', say: '這裡對照的是你在單元寫的學習目標。', target: { h: '^學習目標達成$' } },
      { kind: 'click', say: '選單元「植物的構造」', target: { b: '^植物的構造$', main: true }, until: {} },
      { kind: 'info', say: '按「請 AI 判讀」，AI 會讀學生交的文字，逐條目標找證據。', why: '沒收到紀錄的學生不會被算成「還沒有」。模擬環境不會真的呼叫 AI。', target: { b: '^請 AI 判讀$' } },
    ] };

  G.explore = { title: '怎麼跟 AI 探究學習紀錄？', cat: 'analysis', min: 1, ask: ['學習紀錄探究', '探究', '跨堂', '迷思', '後續教學'], where: ['/explore'], path: 'explore',
    steps: [
      { route: '/explore', kind: 'info', say: '先選要看誰的紀錄：全班、小組或個別學生。', target: { b: '^全班$' } },
      { kind: 'info', say: '可以用這幾個常用問題開始。', target: { b: '^有哪些共同的迷思' } },
      { kind: 'click', say: '點一個問題試試', why: '模擬環境會回一段示範文字，不會真的呼叫 AI。', target: { b: '^下一堂課可以怎麼調整' }, until: {} },
      { kind: 'info', say: '按「送出」。對話會存下來，下次可以接著問。', target: { b: '^送出$' } },
    ] };

  /* ───── 跟著上一堂課：把上面的步驟串成完整的一堂 ───── */
  G.lesson = { title: '跟著上一堂課', cat: 'lesson', min: 4, ask: ['完整', '一堂課', '跟著上'], next: 'learning-analytics',
    done: '你走完了一整堂課：備課、開 QR、收回答、看洞察、投影、結束、課後回顧。',
    stages: [['選課與單元', 0], ['確認教材與分組', 3], ['開始上課', 7], ['學生加入', 9], ['收學生的回答', 11], ['教師洞察', 16], ['展示作品', 19], ['結束課堂', 22], ['課後回顧', 25]],
    steps: [
      { route: '/courses', kind: 'click', say: '今天要上五年甲班的自然。按「進入課程」', why: '情境：五年甲班，自然與生活科技，單元是「植物的構造」。', target: { a: '^進入課程$', nth: 0 }, until: { url: '^/course\\?' } },
      { kind: 'click', say: '選單元「植物的構造」', minWidth: 1241, target: { b: '^植物的構造' }, until: { url: 'unit=unt_plant' } },
      { route: CRS, kind: 'info', say: '先看一眼學習目標。', target: { h: '^學習目標$' } },
      { kind: 'info', say: '確認教材都在。', target: { h: '^教材與資源$' } },
      { kind: 'click', say: '還沒分組。按「學生分組」', target: { b: '^學生分組' }, until: { url: 'tab=groups' } },
      { kind: 'click', say: '按「隨機分組」', target: { b: '^(隨機分組|重新隨機分)$' }, until: { has: { h: '^第 1 組$' } } },
      { kind: 'click', say: '分好了。按「← 回到備課」', target: { b: '^← 回到備課$' }, until: { has: { b: '^開始上課$' } } },
      { kind: 'click', say: '都準備好了。按「開始上課」', target: { b: '^開始上課$' }, until: { url: '^/teach' } },
      { kind: 'info', say: '把 QR 投到大螢幕，請學生打開 APP 掃它。', target: { t: '^482 917$' } },
      { kind: 'wait', say: '學生正在陸續加入', waiting: '等學生加入…', target: { t: '^已加入$' }, until: { text: '已加入 ?([6-9]|[12]\\d) ?／', textIn: 'body' }, timeout: 30000 },
      { kind: 'info', say: '加入的座號亮起來了。', target: { b: '^3 示範三$' } },
      live, someWork,
      { kind: 'info', say: '左邊每一題收到幾位，一直在更新。', target: { b: '^1 ?葉子為什麼' } },
      { kind: 'click', say: '點一位學生的回答，放大來看', target: Object.assign({ nth: 0 }, CARD), until: { has: { b: '^關閉全螢幕$' } } },
      { kind: 'click', say: '按「關閉全螢幕」', target: { b: '^關閉全螢幕$' }, until: { gone: { b: '^關閉全螢幕$' } } },
      { kind: 'click', say: '想知道學生卡在哪？先在右邊勾「我已確認，同意…」', why: '送 AI 之前都會先請你確認。送出去的只有座號代碼，沒有姓名。', ensure: { need: { b: '^教師洞察$', inView: true }, click: { b: '^AI 助理' } }, skipIf: { has: { b: '^關掉$' } }, target: { s: 'input[type=checkbox]', last: true }, until: {} },
      { kind: 'click', say: '再按「開啟」', why: '模擬的 AI 結果，不會真的呼叫 AI。', ensure: { need: { b: '^教師洞察$', inView: true }, click: { b: '^AI 助理' } }, skipIf: { has: { b: '^關掉$' } }, target: { b: '^開啟$' }, until: { gone: { b: '^開啟$' } }, timeout: 15000 },
      { kind: 'info', say: '這是 AI 的初步判讀，下面附學生的原句。', target: { b: '^(關掉|整堂課)$' }, hold: 4200 },
      { kind: 'click', say: '挑幾份給全班看。按「投影」', target: { b: '^投影$' }, until: { has: { b: '^結束投影$' } } },
      { kind: 'click', say: '按「下一題」', target: { b: '^下一題$' }, until: {} },
      { kind: 'click', say: '按「結束投影」', target: { b: '^結束投影$' }, until: { gone: { b: '^結束投影$' } } },
      { kind: 'click', say: '快下課了。按「學習摘要」', target: { b: '學習摘要$' }, until: { has: { h: '^這堂課到目前為止$' } } },
      { kind: 'click', say: '按「結束這堂課」', target: { b: '^結束這堂課$' }, until: { has: { h: '^結束這堂課？$' } } },
      { kind: 'click', say: '再按一次確認', target: { a: '^結束這堂課$' }, until: { url: '^/course' } },
      { route: '/learning', kind: 'info', say: '課後回到「學習歷程」，剛才收到的東西都在作品牆。', target: { b: '^作品牆$' } },
      { kind: 'click', say: '按「AI 對話」，看學生問了 AI 什麼', target: { b: '^AI 對話$' }, until: { url: 'tab=chats' } },
    ] };

  /* ───── 情境挑戰：不給逐步提示 ───── */
  G['ch-groups'] = { title: '挑戰：把五年甲班分成五組', cat: 'challenge', min: 2,
    done: '分成五組、也選好組長了。',
    challenge: { route: GRP, brief: '明天自然課要做小組觀察。請把五年甲班分成五組，並替第 1 組選一位組長。',
      goals: [
        { say: '分成五組', hint: '先用「＋」把組數調到 5，再按「隨機分組」。', target: { b: '^＋$' }, done: { has: { h: '^第 5 組$' }, gone: { h: '^第 6 組$' } } },
        { say: '替一組選組長', hint: '點一位學生，再按「設為組長」。', target: { b: '^設為組長$' }, done: { text: '組長', textIn: 'main' } },
      ] } };
  G['ch-class'] = { title: '挑戰：自己開一堂課', cat: 'challenge', min: 3,
    done: '你自己把一堂課開起來，也收到學生的回答了。',
    challenge: { route: '/home', brief: '你即將上五年甲班的自然課。請進入課堂、等學生加入、開始收回答，最後把學生的回答投影出來。',
      goals: [
        { say: '進入課堂', hint: '首頁按「準備上課」，再按「進入課堂」。', target: { b: '^準備上課' }, done: { url: '^/teach' } },
        { say: '開始收學生的回答', hint: '按「開始收學生的回答」。', target: COLLECT, done: { url: '^/teach', has: { b: '^照座號$' } } },
        { say: '投影給全班看', hint: '教學工具裡有「投影」。', target: { b: '^投影$' }, done: { has: { b: '^結束投影$' } } },
      ] } };

  window.LT_GUIDES = { guides: G,
    cats: [['before', '課前準備'], ['during', '課堂教學'], ['ai', 'AI 教學協作'], ['after', '課後回顧'], ['analysis', '學習分析']],
    /* 首頁「我想…」的入口 */
    intents: [['我是第一次使用', 'tour'], ['我想準備一堂課', 'pick-course'], ['怎麼開始上課', 'start-class'], ['怎麼收學生的學習資料', 'collect'], ['怎麼使用 AI 引導', 'ai-guide'], ['教師洞察與 AI 助理', 'insight'], ['查看學生的學習歷程', 'learning-wall'], ['進行課後分析', 'learning-analytics']] };
})();
