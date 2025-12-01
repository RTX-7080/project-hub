/*********************************************
 * 1. Firebase 초기화
 *********************************************/
const firebaseConfig = {
  apiKey: "AIzaSyAzJqe6-IgOqDh-dRVtjO6833Ic25O-in0",
  authDomain: "project-hub-c0d09.firebaseapp.com",
  projectId: "project-hub-c0d09",
  storageBucket: "project-hub-c0d09.firebasestorage.app",
  messagingSenderId: "418445343402",
  appId: "1:418445343402:web:e3cd089fbfc2033ab96ed3",
};
firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();

/*********************************************
 * 2. Google Sheets 설정
 *********************************************/
const SHEET_ID = "1JbesT47FjO4C1WzuzSCZduLhmZu8gxZl06iSXbIVrJI";
const API_KEY = "AIzaSyA69j8pUen5SeqX1fkboBYn0FntWlG8uoI";
const SHEET_RANGE = "Sheet1!A2:L";

/*********************************************
 * 3. DOM 요소
 *********************************************/
const loginSection = document.getElementById("login-section");
const appSection = document.getElementById("app-section");
const loginBtn = document.getElementById("google-login-btn");
const logoutBtn = document.getElementById("logout-btn");

const welcomeText = document.getElementById("welcome-text");

const searchInput = document.getElementById("search-input");
const filterCategory = document.getElementById("filter-category");
const filterStatus = document.getElementById("filter-status");
const filterPriority = document.getElementById("filter-priority");

const projectListEl = document.getElementById("project-list");

/*********************************************
 * 4. 로그인
 *********************************************/
loginBtn.addEventListener("click", () => {
  auth.signInWithPopup(provider).catch((err) => {
    console.error(err);
    alert("로그인 오류");
  });
});

logoutBtn.addEventListener("click", () => auth.signOut());

/*********************************************
 * 5. 로그인 상태 감시
 *********************************************/
let globalProjects = [];

auth.onAuthStateChanged((user) => {
  if (user) {
    loginSection.style.display = "none";
    appSection.style.display = "block";
    welcomeText.textContent = `${user.displayName} 님`;

    loadSheetData();
  } else {
    loginSection.style.display = "block";
    appSection.style.display = "none";
  }
});

/*********************************************
 * 6. Sheets 데이터 불러오기
 *********************************************/
async function loadSheetData() {
  projectListEl.innerHTML = "불러오는 중…";

  const url =
    `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/` +
    `${encodeURIComponent(SHEET_RANGE)}?key=${API_KEY}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!data.values) {
      projectListEl.innerHTML = "데이터 없음";
      return;
    }

    const rows = data.values;

    globalProjects = rows.map((r) => ({
      id: r[0] || "",
      title: r[1] || "",
      category: r[2] || "",
      tags: (r[3] || "").split(",").map((t) => t.trim()),
      status: r[4] || "",
      updatedAt: r[5] || "",
      notionUrl: r[6] || "",
      driveUrl: r[7] || "",
      description: r[8] || "",
      priority: r[9] || "",
      owner: r[10] || "",
      thumbnailUrl: r[11] || "",
    }));

    // 필터 옵션 자동 생성
    updateFilterOptions();

    renderProjects(globalProjects);
  } catch (e) {
    console.error(e);
    projectListEl.innerHTML = "로드 오류";
  }
}

/*********************************************
 * 7. 필터 옵션 생성(카테고리 자동)
 *********************************************/
function updateFilterOptions() {
  const categories = [...new Set(globalProjects.map((p) => p.category))];

  filterCategory.innerHTML = `<option value="">카테고리 전체</option>`;
  categories.forEach((cat) => {
    if (!cat) return;
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    filterCategory.appendChild(opt);
  });
}

/*********************************************
 * 8. 필터/검색 적용
 *********************************************/
function applyFilters() {
  const keyword = searchInput.value.toLowerCase().trim();
  const cat = filterCategory.value;
  const stat = filterStatus.value;
  const pri = filterPriority.value;

  const filtered = globalProjects.filter((p) => {
    const keyMatch =
      (p.title + p.tags.join(" ") + p.description)
        .toLowerCase()
        .includes(keyword);

    const catMatch = !cat || p.category === cat;
    const statMatch = !stat || p.status === stat;
    const priMatch = !pri || p.priority === pri;

    return keyMatch && catMatch && statMatch && priMatch;
  });

  renderProjects(filtered);
}

// 이벤트 연결
searchInput.addEventListener("input", applyFilters);
filterCategory.addEventListener("change", applyFilters);
filterStatus.addEventListener("change", applyFilters);
filterPriority.addEventListener("change", applyFilters);

/*********************************************
 * 9. 카드 렌더링
 *********************************************/
function renderProjects(projects) {
  projectListEl.innerHTML = "";

  if (projects.length === 0) {
    projectListEl.textContent = "표시할 프로젝트 없음";
    return;
  }

  projects.forEach((p) => {
    const card = document.createElement("div");
    card.className = "project-card";

    // 썸네일
    if (p.thumbnailUrl) {
      const img = document.createElement("img");
      img.src = p.thumbnailUrl;
      img.className = "card-thumb";
      card.appendChild(img);
    }

    const content = document.createElement("div");
    content.className = "card-content";

    const t = document.createElement("h3");
    t.textContent = p.title;
    content.appendChild(t);

    const st = document.createElement("span");
    st.className = `status-label status-${p.status}`;
    st.textContent = p.status;
    content.appendChild(st);

    const meta = document.createElement("p");
    meta.textContent = `카테고리: ${p.category} | 우선순위: ${p.priority} | 담당: ${p.owner}`;
    content.appendChild(meta);

    const desc = document.createElement("p");
    desc.textContent = p.description;
    content.appendChild(desc);

    const linkWrap = document.createElement("p");
    linkWrap.className = "project-links";

    if (p.notionUrl) {
      const a = document.createElement("a");
      a.href = p.notionUrl;
      a.target = "_blank";
      a.textContent = "노션";
      linkWrap.appendChild(a);
    }

    if (p.driveUrl) {
      const a = document.createElement("a");
      a.href = p.driveUrl;
      a.target = "_blank";
      a.textContent = "드라이브";
      linkWrap.appendChild(a);
    }

    content.appendChild(linkWrap);

    card.appendChild(content);
    projectListEl.appendChild(card);
  });
}
