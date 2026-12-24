const SUPABASE_URL = "https://dkimvglwmgzmnmsplwbh.supabase.co";

// ضع مفتاح Supabase الحالي هنا بين علامتي التنصيص
const SUPABASE_KEY = "sb_publishable_X4ay8FxO-ZlI8-YYPr-qzA_8Urvqcjw";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("HUSSEIN STORE connected to Supabase!");

// اختبار الاتصال
supabaseClient
  .from("submissions")
  .select("id")
  .limit(1)
  .then(({ data, error }) => {
    if (error) console.error("Database error:", error.message);
    else console.log("Database connected successfully!", data);
  });


// تسجيل الدخول وإنشاء الحساب
const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const authMessage = document.getElementById("authMessage");

function showAuthMessage(message) {
  if (authMessage) authMessage.textContent = message;
}

if (signupBtn) {
  signupBtn.addEventListener("click", async () => {
    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;

    if (!email || !password) {
      showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور");
      return;
    }

    showAuthMessage("جاري إنشاء الحساب...");

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password
    });

    if (error) {
      showAuthMessage(error.message);
      return;
    }

    showAuthMessage(
      data.session
        ? "تم إنشاء الحساب بنجاح!"
        : "تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب."
    );
  });
}

if (loginBtn) {
  loginBtn.addEventListener("click", async () => {
    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;

    if (!email || !password) {
      showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور");
      return;
    }

    showAuthMessage("جاري تسجيل الدخول...");

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      showAuthMessage(error.message);
      return;
    }

    showAuthMessage("أهلاً بك! تم تسجيل الدخول بنجاح.");
  });
}


// إرسال المحتوى
const addContentForm = document.getElementById("addContentForm");

if (addContentForm) {
  addContentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = document.getElementById("contentTitle").value.trim();
    const description = document.getElementById("contentDescription").value.trim();
    const category = document.getElementById("contentType").value;
    const contentUrl = document.getElementById("contentUrl").value.trim();

    if (!title || !description || !category) {
      alert("يرجى تعبئة جميع الحقول المطلوبة.");
      return;
    }

    const { data: { user }, error: userError } =
      await supabaseClient.auth.getUser();

    if (userError || !user) {
      alert("يجب تسجيل الدخول أولاً لإرسال المحتوى.");
      return;
    }

    const file = document.getElementById("contentFile").files[0];
    let filePath = null;

    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        alert("حجم الملف أكبر من 50 ميجابايت.");
        return;
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      filePath = `${user.id}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabaseClient.storage
        .from("community-content")
        .upload(filePath, file, { upsert: false });

      if (uploadError) {
        alert("فشل رفع الملف: " + uploadError.message);
        return;
      }
    }

    const { error } = await supabaseClient
      .from("submissions")
      .insert({
        title,
        description,
        category,
        content_url: contentUrl || null,
        storage_path: filePath,
        user_id: user.id,
        status: user.id === "b1880a75-2b76-4086-b5ac-39246dcf20d5"
          ? "approved"
          : "pending"
      });

    if (error) {
      alert("حدث خطأ أثناء الإرسال: " + error.message);
      return;
    }

    alert("تم نشر المحتوى بنجاح على HUSSEIN STORE.");
    addContentForm.reset();

    const notice = document.getElementById("notice");
    if (notice && notice.open) notice.close();

    showPage();
  });
}


// نظام المفضلة ❤️
function getFavorites() {
  return JSON.parse(localStorage.getItem("husseinFavorites") || "[]");
}

function toggleFavorite(itemId, button) {
  let favorites = getFavorites();

  if (favorites.includes(itemId)) {
    favorites = favorites.filter(id => id !== itemId);
    button.textContent = "🤍";
  } else {
    favorites.push(itemId);
    button.textContent = "❤️";
  }

  localStorage.setItem("husseinFavorites", JSON.stringify(favorites));
}

function createFavoriteButton(itemId) {
  const button = document.createElement("button");

  button.textContent = getFavorites().includes(itemId) ? "❤️" : "🤍";
  button.title = "إضافة إلى المفضلة";

  button.addEventListener("click", () => {
    toggleFavorite(itemId, button);
  });

  return button;
}


// تنسيق بطاقات المحتوى
function createCard() {
  const card = document.createElement("div");
  card.style.padding = "15px";
  card.style.borderRadius = "14px";
  card.style.background = "var(--card-bg, #ffffff)";
  card.style.color = "var(--card-color, #222222)";
  card.style.boxShadow = "0 3px 12px rgba(0,0,0,0.12)";
  return card;
}

function createGrid(container) {
  if (!container) return null;

  container.innerHTML = "";

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
  grid.style.gap = "20px";
    container.appendChild(grid);
  return grid;
}


// عرض الألعاب أو التطبيقات
async function loadApprovedLinks(category) {
  const containerId = category === "games" ? "gamesList" : "appsList";
  const container = document.getElementById(containerId);
  const grid = createGrid(container);

  if (!grid) return;

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id, title, description, category, content_url")
    .eq("status", "approved")
    .eq("category", category)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في تحميل المحتوى:", error);
    return;
  }

  for (const item of data || []) {
    const card = createCard();

    const title = document.createElement("h3");
    title.textContent = (category === "games" ? "🎮 " : "📱 ") + item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

    card.append(title, description);
    card.appendChild(createFavoriteButton(item.content_url || item.title));

    if (item.content_url) {
      try {
        const url = new URL(item.content_url);

        if (url.protocol === "https:" || url.protocol === "http:") {
          const link = document.createElement("a");
          link.href = url.href;
          link.textContent = "فتح المحتوى";
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          card.appendChild(link);
        }
      } catch (error) {
        console.error("رابط غير صالح:", item.content_url);
      }
    }

    grid.appendChild(card);
await addReviewsSection(card, item.id);
  }
}


// عرض الصور
async function loadApprovedImages() {
  const container = document.getElementById("photosList");
  const grid = createGrid(container);

  if (!grid) return;

  const { data, error } = await supabaseClient
    .from("submissions")
   .select("id, title, description, storage_path")
    .eq("status", "approved")
    .eq("category", "photos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في تحميل الصور:", error);
    return;
  }

  for (const item of data || []) {
    if (!item.storage_path) continue;

    const { data: file, error: fileError } = await supabaseClient.storage
      .from("community-content")
      .createSignedUrl(item.storage_path, 3600);

    if (fileError) {
      console.error(fileError);
      continue;
    }

    const card = createCard();

    const image = document.createElement("img");
    image.src = file.signedUrl;
    image.alt = item.title;
    image.style.width = "100%";
    image.style.aspectRatio = "4 / 3";
    image.style.objectFit = "cover";
    image.style.borderRadius = "10px";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

    card.append(image, title, description);
    card.appendChild(createFavoriteButton(item.storage_path));

    grid.appendChild(card);
    await addReviewsSection(card, item.id);
  }
}


// عرض الفيديوهات
async function loadApprovedVideos() {
  const container = document.getElementById("videosList");
  const grid = createGrid(container);

  if (!grid) return;

  const { data, error } = await supabaseClient
    .from("submissions")
   .select("id, title, description, content_url, storage_path")
    .eq("status", "approved")
    .eq("category", "videos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في تحميل الفيديوهات:", error);
    return;
  }

  for (const item of data || []) {
    const card = createCard();

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

    card.append(title, description);

    let videoUrl = item.content_url || null;

    if (item.storage_path) {
      const { data: file, error: fileError } = await supabaseClient.storage
        .from("community-content")
        .createSignedUrl(item.storage_path, 3600);

      if (!fileError) videoUrl = file.signedUrl;
    }

    if (videoUrl) {
      const video = document.createElement("video");
      video.src = videoUrl;
      video.controls = true;
      video.style.width = "100%";
      video.style.borderRadius = "10px";
      card.appendChild(video);
    }

    card.appendChild(
      createFavoriteButton(item.storage_path || item.content_url || item.title)
    );

    grid.appendChild(card);
    await addReviewsSection(card, item.id);
  }
}


// عرض المفضلة
async function loadFavorites() {
  const container = document.getElementById("favoritesList");
  if (!container) return;

  container.innerHTML = "<p>جاري تحميل المفضلة...</p>";

  const favorites = getFavorites();

  if (favorites.length === 0) {
    container.innerHTML = "<p>لم تضف أي محتوى للمفضلة بعد ❤️</p>";
    return;
  }

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("title, description, category, content_url, storage_path")
    .eq("status", "approved");

  if (error) {
    container.textContent = "حدث خطأ أثناء تحميل المفضلة.";
    console.error(error);
    return;
  }

  container.innerHTML = "";

  const savedItems = (data || []).filter(item =>
    favorites.includes(item.storage_path) ||
    favorites.includes(item.content_url || item.title)
  );

  if (savedItems.length === 0) {
    container.textContent = "لا توجد عناصر محفوظة حالياً.";
    return;
  }

  for (const item of savedItems) {
    const card = createCard();

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";
        card.append(title, description);

    if (item.category === "photos" && item.storage_path) {
      const { data: file, error: fileError } = await supabaseClient.storage
        .from("community-content")
        .createSignedUrl(item.storage_path, 3600);

      if (!fileError) {
        const image = document.createElement("img");
        image.src = file.signedUrl;
        image.alt = item.title;
        image.style.width = "100%";
        image.style.maxWidth = "300px";
        image.style.borderRadius = "10px";
        card.appendChild(image);
      }
    }

    if (item.category === "videos" && item.storage_path) {
      const { data: file, error: fileError } = await supabaseClient.storage
        .from("community-content")
        .createSignedUrl(item.storage_path, 3600);

      if (!fileError) {
        const video = document.createElement("video");
        video.src = file.signedUrl;
        video.controls = true;
        video.style.width = "100%";
        card.appendChild(video);
      }
    }

    if (item.content_url) {
      const link = document.createElement("a");
      link.href = item.content_url;
      link.textContent = "فتح المحتوى";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.appendChild(link);
    }

    container.appendChild(card);
  }
}


// التنقل بين صفحات الموقع
function showPage() {
  const page = location.hash.replace("#", "") || "home";

  const categories = document.getElementById("categories");
  const discover = document.querySelector(".discover");
  const upload = document.getElementById("upload");
  const favorites = document.getElementById("favorites");

  const pages = {
  games: document.getElementById("gamesPage"),
  apps: document.getElementById("appsPage"),
  photos: document.getElementById("photosPage"),
  videos: document.getElementById("videosPage"),
  profile: document.getElementById("profilePage"),
  admin: document.getElementById("adminPage")
};
  const isHome = page === "home";
  const main = document.getElementById("home");
const header = document.querySelector("header");
const footer = document.querySelector("footer");

if (main) main.style.display = page === "admin" ? "none" : "";
if (header) header.style.display = page === "admin" ? "none" : "";
if (footer) footer.style.display = page === "admin" ? "none" : "";
  if (page === "admin") {
  loadAdminDashboard();
}

  if (categories) categories.style.display = isHome ? "" : "none";
  if (discover) discover.style.display = isHome ? "" : "none";

  if (upload) {
    upload.style.display = isHome || page === "upload" ? "" : "none";
  }

  if (favorites) {
    favorites.style.display = page === "favorites" ? "" : "none";
  }

  Object.entries(pages).forEach(([name, element]) => {
    if (element) {
      element.style.display = page === name ? "" : "none";
    }
  });

  if (page === "games") loadApprovedLinks("games");
  if (page === "apps") loadApprovedLinks("apps");
  if (page === "photos") loadApprovedImages();
  if (page === "videos") loadApprovedVideos();
  if (page === "favorites") loadFavorites();
  if (page === "profile") loadUserProfile();
}

window.addEventListener("hashchange", showPage);
showPage();

// نظام الإشعارات 🔔

async function loadNotifications() {
  const { data: notifications, error } = await supabaseClient
    .from("notifications")
    .select("id, title, message, is_read, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Notifications error:", error.message);
    return;
  }

  const count = document.getElementById("notificationCount");
  const list = document.getElementById("notificationsList");

  if (!count || !list) return;

  const unread = notifications.filter(item => !item.is_read);
  count.textContent = unread.length;

  if (notifications.length === 0) {
    list.textContent = "لا توجد إشعارات حالياً";
    return;
  }

  list.innerHTML = "";

  notifications.forEach(item => {
    const notification = document.createElement("div");
    notification.style.padding = "10px";
    notification.style.borderBottom = "1px solid #ddd";
    notification.style.cursor = "pointer";
    notification.style.background = item.is_read ? "#fff" : "#e8f3ff";

    const title = document.createElement("strong");
    title.textContent = item.title;

    const message = document.createElement("p");
    message.textContent = item.message;

    notification.append(title, message);

    notification.addEventListener("click", async () => {
      if (!item.is_read) {
        const { error } = await supabaseClient
          .from("notifications")
          .update({ is_read: true })
          .eq("id", item.id);

        if (error) {
          console.error("Mark notification error:", error.message);
          return;
        }

        loadNotifications();
      }
    });

    list.appendChild(notification);
  });
}

function setupNotifications() {
  const button = document.getElementById("notificationButton");
  const panel = document.getElementById("notificationPanel");

  if (!button || !panel) return;

  button.addEventListener("click", () => {
    panel.style.display =
      panel.style.display === "none" ? "block" : "none";

    if (panel.style.display === "block") {
      loadNotifications();
    }
  });

  loadNotifications();
}

// تشغيل الإشعارات عند وجود مستخدم مسجل الدخول
supabaseClient.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error("Session error:", error.message);
    return;
  }

  if (data.session) {
    setupNotifications();
  }
});

// تشغيلها بعد تسجيل الدخول
supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" && session) {
    setupNotifications();
  }
});

// نظام الملف الشخصي 👤

async function loadUserProfile() {
  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !user) {
    alert("سجّل الدخول أولاً لعرض ملفك الشخصي.");
    return;
  }

  const profilePage = document.getElementById("profilePage");
  const name = document.getElementById("profileName");
  const email = document.getElementById("profileEmail");
  const count = document.getElementById("profilePostsCount");
  const posts = document.getElementById("profilePosts");

  name.textContent =
    user.user_metadata?.full_name || "مستخدم HUSSEIN STORE";

  email.textContent = user.email || "";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,status")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
    if (error) {
    console.error("Profile error:", error.message);
    posts.textContent = "تعذر تحميل المحتويات.";
    return;
  }

  count.textContent = data.length;
  posts.innerHTML = "";

  if (data.length === 0) {
    posts.textContent = "لم تنشر أي محتوى حتى الآن.";
  }

  data.forEach(item => {
    const card = document.createElement("div");
    card.style.cssText =
      "padding:15px;margin:12px 0;border:1px solid #ddd;border-radius:12px;";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

    const status = document.createElement("small");
    status.textContent =
      item.status === "approved" ? "✅ منشور" : "⏳ بانتظار المراجعة";

    card.append(title, description, status);
    posts.appendChild(card);
  });
}

// إضافة رابط الملف الشخصي
const profileLink = document.createElement("a");
profileLink.href = "#profile";
profileLink.textContent = "👤 ملفي الشخصي";
profileLink.style.cssText = "padding:10px;display:inline-block;";

const nav = document.querySelector("nav");
if (nav && !document.querySelector('[href="#profile"]')) {
  nav.appendChild(profileLink);
}

// عرض صفحة الملف الشخصي
const originalShowPage = showPage;

showPage = function () {
  if (location.hash === "#profile") {
    document.querySelectorAll(
      "#gamesPage,#appsPage,#photosPage,#videosPage,#profilePage,#favorites,#approvedImages"
    ).forEach(page => page.style.display = "none");

    document.getElementById("profilePage").style.display = "block";
    loadUserProfile();
    return;
  }

  originalShowPage();
  document.getElementById("profilePage").style.display = "none";
};

window.addEventListener("hashchange", showPage);
// ===============================
// نظام التعليقات والتقييمات
// ===============================

async function addReviewsSection(card, submissionId) {
  if (!card || !submissionId) return;

  const section = document.createElement("div");
  section.className = "reviews-section";
  section.style.cssText = "margin-top:15px;padding:12px;border-top:1px solid #ddd;";

  const heading = document.createElement("h3");
  heading.textContent = "⭐ التقييمات والتعليقات";

  const summary = document.createElement("p");
  summary.textContent = "جارٍ تحميل التقييمات...";

  const reviewsList = document.createElement("div");

  const form = document.createElement("div");
  form.style.cssText = "display:grid;gap:8px;margin-top:12px;";

  const rating = document.createElement("select");
  rating.innerHTML = `
    <option value="5">⭐⭐⭐⭐⭐ - 5</option>
    <option value="4">⭐⭐⭐⭐ - 4</option>
    <option value="3">⭐⭐⭐ - 3</option>
    <option value="2">⭐⭐ - 2</option>
    <option value="1">⭐ - 1</option>
  `;

  const comment = document.createElement("textarea");
  comment.placeholder = "اكتب تعليقك هنا...";
  comment.maxLength = 1000;

  const submit = document.createElement("button");
  submit.textContent = "إرسال التقييم";

  const message = document.createElement("p");

  form.append(rating, comment, submit, message);
  section.append(heading, summary, reviewsList, form);
  card.appendChild(section);

  async function loadReviews() {
    const { data, error } = await supabaseClient
      .from("reviews")
      .select("rating, comment, display_name, created_at")
      .eq("submission_id", submissionId)
      .order("created_at", { ascending: false });

    if (error) {
      summary.textContent = "تعذر تحميل التقييمات.";
      console.error("Reviews load error:", error);
      return;
    }

    const reviews = data || [];
    const average = reviews.length
      ? (
          reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
          reviews.length
        ).toFixed(1)
      : "0";

    summary.textContent = `⭐ ${average} من 5 — ${reviews.length} تقييم`;
    reviewsList.replaceChildren();

    if (!reviews.length) {
      reviewsList.textContent = "لا توجد تعليقات حتى الآن.";
      return;
    }

    reviews.forEach(review => {
      const item = document.createElement("div");
      item.style.cssText = "padding:10px 0;border-bottom:1px solid #eee;";

      const name = document.createElement("strong");
      name.textContent = review.display_name || "مستخدم HUSSEIN STORE";

      const stars = document.createElement("strong");
      stars.textContent = "⭐".repeat(Number(review.rating) || 0);

      const reviewText = document.createElement("p");
      reviewText.textContent = review.comment || "";

      item.append(name, document.createElement("br"), stars, reviewText);
      reviewsList.appendChild(item);
    });
  }

  submit.addEventListener("click", async () => {
    message.textContent = "";

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError) {
      message.textContent = "تعذر التحقق من تسجيل الدخول.";
      console.error(sessionError);
      return;
    }

    const user = sessionData.session?.user;

    if (!user) {
      message.textContent = "سجّل الدخول أولاً لإضافة تقييم.";
      return;
    }

    const reviewComment = comment.value.trim();

    if (!reviewComment) {
      message.textContent = "اكتب تعليقك أولاً.";
      return;
    }

    const displayName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      "مستخدم HUSSEIN STORE";

    submit.disabled = true;
    submit.textContent = "جارٍ الإرسال...";

    const { error } = await supabaseClient
      .from("reviews")
      .upsert(
        {
          submission_id: submissionId,
          user_id: user.id,
          rating: Number(rating.value),
          comment: reviewComment,
          display_name: displayName
        },
        {
          onConflict: "submission_id,user_id"
        }
      );

    submit.disabled = false;
    submit.textContent = "إرسال التقييم";

    if (error) {
      message.textContent = "حدث خطأ أثناء إرسال التقييم.";
      console.error("Review save error:", error);
      return;
    }

    message.textContent = "تم حفظ تقييمك بنجاح!";
    comment.value = "";
    await loadReviews();
  });

  await loadReviews();
}
// =================================
// لوحة تحكم المدير HUSSEIN STORE
// =================================

const ADMIN_USER_ID = "b1880a75-2b76-4086-b5ac-39246dcf20d5";

async function loadAdminDashboard() {
  const adminPage = document.getElementById("adminPage");
  const submissionsBox = document.getElementById("adminSubmissions");

  if (!adminPage || !submissionsBox) return;

  const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

  if (authError || !user || user.id !== ADMIN_USER_ID) {
    adminPage.style.display = "none";
    alert("هذه الصفحة مخصصة لمدير الموقع فقط.");
    return;
  }

  adminPage.style.display = "block";
  await loadAdminUsers();
  submissionsBox.textContent = "جارٍ تحميل المنشورات...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    submissionsBox.textContent = "تعذر تحميل المنشورات: " + error.message;
    console.error(error);
    return;
  }

  const items = data || [];

  document.getElementById("adminTotal").textContent = items.length;
  document.getElementById("adminPending").textContent =
    items.filter(item => item.status === "pending").length;
  document.getElementById("adminApproved").textContent =
    items.filter(item => item.status === "approved").length;

  submissionsBox.replaceChildren();

  if (!items.length) {
    submissionsBox.textContent = "لا توجد منشورات حالياً.";
    return;
  }

  items.forEach(item => {
    const card = document.createElement("div");
    card.style.cssText =
      "padding:15px;margin:12px 0;border:1px solid #ddd;border-radius:12px;";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

    const status = document.createElement("p");
    status.textContent = "الحالة: " + item.status;

    card.append(title, description, status);

    if (item.status !== "approved") {
      const approve = document.createElement("button");
      approve.textContent = "✅ موافقة";

      approve.addEventListener("click", async () => {
        approve.disabled = true;

        const { error } = await supabaseClient
          .from("submissions")
          .update({ status: "approved" })
          .eq("id", item.id);

        if (error) {
          alert("فشلت الموافقة: " + error.message);
          approve.disabled = false;
          return;
        }

        await loadAdminDashboard();
      });

      card.appendChild(approve);
    }

    if (item.status !== "rejected") {
      const reject = document.createElement("button");
      reject.textContent = "❌ رفض";

      reject.addEventListener("click", async () => {
        if (!confirm("هل تريد رفض هذا المنشور؟")) return;

        reject.disabled = true;

        const { error } = await supabaseClient
          .from("submissions")
          .update({ status: "rejected" })
          .eq("id", item.id);

        if (error) {
          alert("فشل الرفض: " + error.message);
          reject.disabled = false;
          return;
        }

        await loadAdminDashboard();
      });

      card.appendChild(reject);
    }

    const remove = document.createElement("button");
    remove.textContent = "🗑️ حذف";
    remove.style.marginRight = "8px";

    remove.addEventListener("click", async () => {
      if (!confirm("هل أنت متأكد من حذف المنشور نهائياً؟")) return;

      remove.disabled = true;

      const { error } = await supabaseClient
        .from("submissions")
        .delete()
        .eq("id", item.id);

      if (error) {
        alert("فشل الحذف: " + error.message);
        remove.disabled = false;
        return;
      }

      await loadAdminDashboard();
    });

    card.appendChild(remove);
    submissionsBox.appendChild(card);
  });
}


// زر دخول لوحة المدير
function setupAdminDashboard() {
  const adminPage = document.getElementById("adminPage");

  if (!adminPage) return;

  const nav = document.querySelector("nav");

  if (nav && !document.getElementById("adminLink")) {
    const link = document.createElement("a");
    link.id = "adminLink";
    link.href = "#admin";
    link.textContent = "🛠️ لوحة المدير";
    link.style.cssText = "padding:10px;display:inline-block;";
    nav.appendChild(link);
  }

  if (location.hash === "#admin") {
    loadAdminDashboard();
  }
}
// =================================
// إدارة المستخدمين
// =================================

async function loadAdminUsers() {
  const box = document.getElementById("adminUsers");
  const search = document.getElementById("adminUserSearch");

  if (!box) return;

  const { data: { user } } = await supabaseClient.auth.getUser();

  if (!user || user.id !== ADMIN_USER_ID) {
    box.textContent = "غير مصرح لك بعرض المستخدمين.";
    return;
  }

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,email,display_name,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = "تعذر تحميل المستخدمين: " + error.message;
    return;
  }

  function renderUsers(query = "") {
    box.replaceChildren();

    const users = (data || []).filter(item =>
      (item.email || "").toLowerCase().includes(query.toLowerCase()) ||
      (item.display_name || "").toLowerCase().includes(query.toLowerCase())
    );

    if (!users.length) {
      box.textContent = "لا يوجد مستخدمون مطابقون.";
      return;
    }

    users.forEach(item => {
      const card = document.createElement("div");
      card.style.cssText =
        "padding:15px;margin:12px 0;border:1px solid #ddd;border-radius:12px;";

      const name = document.createElement("h3");
      name.textContent = item.display_name || "مستخدم HUSSEIN STORE";

      const email = document.createElement("p");
      email.textContent = "📧 " + (item.email || "لا يوجد بريد");

      const date = document.createElement("p");
      date.textContent = "📅 تاريخ التسجيل: " +
        new Date(item.created_at).toLocaleDateString("ar-JO");

      card.append(name, email, date);
      box.appendChild(card);
    });
  }

  renderUsers();

  if (search && !search.dataset.connected) {
    search.addEventListener("input", () => renderUsers(search.value));
    search.dataset.connected = "true";
  }
}
supabaseClient.auth.onAuthStateChange((event, session) => {
  if (session) {
    setupAdminDashboard();
  }
});

window.addEventListener("hashchange", () => {
  if (location.hash === "#admin") {
    loadAdminDashboard();
  }
});
