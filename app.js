
const SUPABASE_URL = "https://dkimvglwmgzmnmsplwbh.supabase.co";
const SUPABASE_KEY = "sb_publishable_X4ay8FxO-ZlI8-YYPr-qzA_8Urvqcjw";

const ADMIN_USER_ID = "b1880a75-2b76-4086-b5ac-39246dcf20d5";
const STORAGE_BUCKET = "community-content";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("HUSSEIN STORE connected to Supabase!");

supabaseClient
  .from("submissions")
  .select("id")
  .limit(1)
  .then(({ data, error }) => {
    if (error) {
      console.error("Database error:", error.message);
    } else {
      console.log("Database connected successfully!", data);
    }
  });


// =================================
// أدوات عامة
// =================================

function getElement(id) {
  return document.getElementById(id);
}

function showMessage(message) {
  alert(message);
}

function getSafeUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch (error) {
    console.error("Invalid URL:", value);
  }

  return null;
}

async function getCurrentUser() {
  const { data, error } = await supabaseClient.auth.getUser();

  if (error) {
    console.error("User error:", error.message);
    return null;
  }

  return data.user || null;
}


// =================================
// تسجيل الدخول وإنشاء الحساب
// =================================

const loginBtn = getElement("loginBtn");
const signupBtn = getElement("signupBtn");
const authMessage = getElement("authMessage");

function showAuthMessage(message) {
  if (authMessage) {
    authMessage.textContent = message;
  }
}

if (signupBtn) {
  signupBtn.addEventListener("click", async () => {
    const email = getElement("authEmail")?.value.trim();
    const password = getElement("authPassword")?.value;

    if (!email || !password) {
      showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    if (password.length < 6) {
      showAuthMessage("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    signupBtn.disabled = true;
    showAuthMessage("جاري إنشاء الحساب...");

    try {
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
    } catch (error) {
      console.error(error);
      showAuthMessage("حدث خطأ أثناء إنشاء الحساب.");
    } finally {
      signupBtn.disabled = false;
    }
  });
}

if (loginBtn) {
  loginBtn.addEventListener("click", async () => {
    const email = getElement("authEmail")?.value.trim();
    const password = getElement("authPassword")?.value;

    if (!email || !password) {
      showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    loginBtn.disabled = true;
    showAuthMessage("جاري تسجيل الدخول...");

    try {
      const { error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        showAuthMessage(error.message);
        return;
      }

      showAuthMessage("أهلاً بك! تم تسجيل الدخول بنجاح.");

      const dialog = getElement("loginDialog");
      if (dialog?.open) dialog.close();

      setupNotifications();
      setupAdminDashboard();

      if (location.hash === "#profile") {
        loadUserProfile();
      }
    } catch (error) {
      console.error(error);
      showAuthMessage("حدث خطأ أثناء تسجيل الدخول.");
    } finally {
      loginBtn.disabled = false;
    }
  });
}


// =================================
// إرسال المحتوى
// =================================

const addContentForm = getElement("addContentForm");

if (addContentForm) {
  addContentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = getElement("contentTitle")?.value.trim();
    const description = getElement("contentDescription")?.value.trim();
    const category = getElement("contentType")?.value;
    const contentUrl = getElement("contentUrl")?.value.trim();

    const fileInput = getElement("contentFile");
    const file = fileInput?.files?.[0] || null;

    if (!title || !description || !category) {
      showMessage("يرجى تعبئة جميع الحقول المطلوبة.");
      return;
    }

    if (!["games", "apps", "photos", "videos"].includes(category)) {
      showMessage("نوع المحتوى غير صحيح.");
      return;
    }

    if (contentUrl && !getSafeUrl(contentUrl)) {
      showMessage("يرجى إدخال رابط صحيح يبدأ بـ https أو http.");
      return;
    }

    if (file && file.size > 50 * 1024 * 1024) {
      showMessage("حجم الملف أكبر من 50 ميجابايت.");
      return;
    }

    if (file && category !== "photos" && category !== "videos") {
      showMessage("رفع الملفات متاح للصور والفيديوهات فقط.");
      return;
    }

    const submitButton = addContentForm.querySelector(
      'button[type="submit"]'
    );

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "جارٍ الإرسال...";
    }

    let uploadedPath = null;

    try {
      const user = await getCurrentUser();

      if (!user) {
        showMessage("يجب تسجيل الدخول أولاً لإرسال المحتوى.");
        return;
      }

      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

        uploadedPath =
          `${user.id}/${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabaseClient.storage
          .from(STORAGE_BUCKET)
          .upload(uploadedPath, file, {
            upsert: false
          });

        if (uploadError) {
          showMessage("فشل رفع الملف: " + uploadError.message);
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
          storage_path: uploadedPath,
          user_id: user.id,
          status: user.id === ADMIN_USER_ID ? "approved" : "pending"
        });

      if (error) {
        console.error("Submission error:", error);

        // محاولة تنظيف الملف إذا فشل حفظ المنشور
        if (uploadedPath) {
          await supabaseClient.storage
            .from(STORAGE_BUCKET)
            .remove([uploadedPath]);
        }

        showMessage("حدث خطأ أثناء الإرسال: " + error.message);
        return;
      }

      showMessage(
        user.id === ADMIN_USER_ID
          ? "تم نشر المحتوى بنجاح."
          : "تم إرسال المحتوى بنجاح، وهو الآن بانتظار مراجعة المدير."
      );

      addContentForm.reset();

      const notice = getElement("notice");
      if (notice?.open) notice.close();

      showPage();
    } catch (error) {
      console.error("Upload error:", error);
      showMessage("حدث خطأ غير متوقع أثناء إرسال المحتوى.");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "إرسال المحتوى";
      }
    }
  });
}


// =================================
// نظام المفضلة
// =================================

function getFavorites() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("husseinFavorites") || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function saveFavorites(favorites) {
  localStorage.setItem(
    "husseinFavorites",
    JSON.stringify(favorites)
  );
}

function toggleFavorite(itemId, button) {
  let favorites = getFavorites();

  if (favorites.includes(itemId)) {
    favorites = favorites.filter(id => id !== itemId);
    button.textContent = "🤍";
    button.title = "إضافة إلى المفضلة";
  } else {
    favorites.push(itemId);
    button.textContent = "❤️";
    button.title = "إزالة من المفضلة";
  }

  saveFavorites(favorites);
}

function createFavoriteButton(itemId) {
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = getFavorites().includes(itemId) ? "❤️" : "🤍";
  button.title = "إضافة إلى المفضلة";

  button.addEventListener("click", () => {
    toggleFavorite(itemId, button);
  });

  return button;
}


// =================================
// تصميم بطاقات المحتوى
// =================================

function createCard() {
  const card = document.createElement("div");

  card.className = "content-card";

  card.style.cssText = `
    padding:15px;
    border-radius:14px;
    background:var(--card-bg, #ffffff);
    color:var(--card-color, #222222);
    box-shadow:0 3px 12px rgba(0,0,0,0.12);
    overflow:hidden;
  `;

  return card;
}

function createGrid(container) {
  if (!container) return null;

  container.replaceChildren();

  const grid = document.createElement("div");

  grid.style.cssText = `
    display:grid;
    grid-template-columns:repeat(auto-fit,minmax(220px,1fr));
    gap:20px;
  `;

  container.appendChild(grid);

  return grid;
}

function createTextElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text || "";
  return element;
}

async function getSignedFileUrl(path) {
  if (!path) return null;

  const { data, error } = await supabaseClient.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, 3600);

  if (error) {
    console.error("Storage error:", error.message);
    return null;
  }

  return data?.signedUrl || null;
}


// =================================
// عرض الألعاب والتطبيقات
// =================================

async function loadApprovedLinks(category) {
  const containerId =
    category === "games" ? "gamesList" : "appsList";

  const container = getElement(containerId);
  const grid = createGrid(container);

  if (!grid) return;

  grid.textContent = "جارٍ تحميل المحتوى...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,content_url,storage_path")
    .eq("status", "approved")
    .eq("category", category)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Content loading error:", error);
    grid.textContent = "تعذر تحميل المحتوى حالياً.";
    return;
  }

  grid.replaceChildren();

  if (!data?.length) {
    grid.textContent = "لا يوجد محتوى حالياً.";
    return;
  }

  for (const item of data) {
    const card = createCard();

    const icon = category === "games" ? "🎮 " : "📱 ";

    card.append(
      createTextElement("h3", icon + item.title),
      createTextElement("p", item.description)
    );

    const favoriteId =
      item.storage_path || item.content_url || item.title;

    card.appendChild(createFavoriteButton(favoriteId));

    const url = getSafeUrl(item.content_url);

    if (url) {
      const link = document.createElement("a");

      link.href = url;
      link.textContent = "فتح المحتوى";
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      card.appendChild(link);
    }

    grid.appendChild(card);

    await addReviewsSection(card, item.id);
  }
}


// =================================
// عرض الصور
// =================================

async function loadApprovedImages() {
  const container = getElement("photosList");
  const grid = createGrid(container);

  if (!grid) return;

  grid.textContent = "جارٍ تحميل الصور...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,storage_path,content_url")
    .eq("status", "approved")
    .eq("category", "photos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Photos error:", error);
    grid.textContent = "تعذر تحميل الصور.";
    return;
  }

  grid.replaceChildren();

  if (!data?.length) {
    grid.textContent = "لا توجد صور حالياً.";
    return;
  }

  for (const item of data) {
    const imageUrl = item.storage_path
      ? await getSignedFileUrl(item.storage_path)
      : getSafeUrl(item.content_url);

    if (!imageUrl) continue;

    const card = createCard();

    const image = document.createElement("img");

    image.src = imageUrl;
    image.alt = item.title || "صورة";
    image.loading = "lazy";

    image.style.cssText = `
      width:100%;
      aspect-ratio:4/3;
      object-fit:cover;
      border-radius:10px;
    `;

    card.append(
      image,
      createTextElement("h3", item.title),
      createTextElement("p", item.description)
    );

    const favoriteId =
      item.storage_path || item.content_url || item.title;

    card.appendChild(createFavoriteButton(favoriteId));

    grid.appendChild(card);

    await addReviewsSection(card, item.id);
  }
}


// =================================
// عرض الفيديوهات
// =================================

async function loadApprovedVideos() {
  const container = getElement("videosList");
  const grid = createGrid(container);

  if (!grid) return;

  grid.textContent = "جارٍ تحميل الفيديوهات...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,content_url,storage_path")
    .eq("status", "approved")
    .eq("category", "videos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Videos error:", error);
    grid.textContent = "تعذر تحميل الفيديوهات.";
    return;
  }

  grid.replaceChildren();

  if (!data?.length) {
    grid.textContent = "لا توجد فيديوهات حالياً.";
    return;
  }

  for (const item of data) {
    const card = createCard();

    card.append(
      createTextElement("h3", item.title),
      createTextElement("p", item.description)
    );

    let videoUrl = item.storage_path
      ? await getSignedFileUrl(item.storage_path)
      : getSafeUrl(item.content_url);

    if (videoUrl) {
      const video = document.createElement("video");

      video.src = videoUrl;
      video.controls = true;
      video.preload = "metadata";

      video.style.cssText = `
        width:100%;
        border-radius:10px;
      `;

      card.appendChild(video);
    }

    const favoriteId =
      item.storage_path || item.content_url || item.title;

    card.appendChild(createFavoriteButton(favoriteId));

    grid.appendChild(card);

    await addReviewsSection(card, item.id);
  }
}


// =================================
// عرض المفضلة
// =================================

async function loadFavorites() {
  const container = getElement("favoritesList");

  if (!container) return;

  container.textContent = "جارٍ تحميل المفضلة...";

  const favorites = getFavorites();

  if (!favorites.length) {
    container.textContent = "لم تضف أي محتوى للمفضلة بعد ❤️";
    return;
  }

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,content_url,storage_path")
    .eq("status", "approved");

  if (error) {
    console.error("Favorites error:", error);
    container.textContent = "حدث خطأ أثناء تحميل المفضلة.";
    return;
  }

  container.replaceChildren();

  const savedItems = (data || []).filter(item =>
    favorites.includes(item.storage_path) ||
    favorites.includes(item.content_url) ||
    favorites.includes(item.title)
  );

  if (!savedItems.length) {
    container.textContent = "لا توجد عناصر محفوظة حالياً.";
    return;
  }

  const grid = createGrid(container);

  for (const item of savedItems) {
    const card = createCard();

    card.append(
      createTextElement("h3", item.title),
      createTextElement("p", item.description)
    );

    if (item.category === "photos") {
      const url = item.storage_path
        ? await getSignedFileUrl(item.storage_path)
        : getSafeUrl(item.content_url);

      if (url) {
        const image = document.createElement("img");

        image.src = url;
        image.alt = item.title;
        image.loading = "lazy";

        image.style.cssText = `
          width:100%;
          max-width:300px;
          border-radius:10px;
        `;

        card.appendChild(image);
      }
    }

    if (item.category === "videos") {
      const url = item.storage_path
        ? await getSignedFileUrl(item.storage_path)
        : getSafeUrl(item.content_url);

      if (url) {
        const video = document.createElement("video");

        video.src = url;
        video.controls = true;
        video.preload = "metadata";
        video.style.width = "100%";

        card.appendChild(video);
      }
    }

    if (item.category === "games" || item.category === "apps") {
      const url = getSafeUrl(item.content_url);

      if (url) {
        const link = document.createElement("a");

        link.href = url;
        link.textContent = "فتح المحتوى";
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        card.appendChild(link);
      }
    }

    const favoriteId =
      item.storage_path || item.content_url || item.title;

    card.appendChild(createFavoriteButton(favoriteId));

    grid.appendChild(card);
  }
}


// =================================
// البحث في المحتوى
// =================================

let searchRequestNumber = 0;

async function filterCards() {
  const searchInput = getElement("search");
  const results = getElement("results");
  const empty = getElement("empty");

  if (!searchInput || !results || !empty) return;

  const query = searchInput.value.trim();
  const requestNumber = ++searchRequestNumber;

  results.replaceChildren();

  if (!query) {
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  results.textContent = "جارٍ البحث...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,content_url,storage_path")
    .eq("status", "approved")
    .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
    .order("created_at", { ascending: false })
    .limit(30);

  if (requestNumber !== searchRequestNumber) return;

  if (error) {
    console.error("Search error:", error);
    results.textContent = "حدث خطأ أثناء البحث.";
    return;
  }

  results.replaceChildren();

  if (!data?.length) {
    results.textContent = "لا توجد نتائج مطابقة لبحثك.";
    return;
  }

  for (const item of data) {
    if (requestNumber !== searchRequestNumber) return;

    const card = createCard();

    card.append(
      createTextElement("h3", item.title),
      createTextElement("p", item.description)
    );

    if (item.category === "photos" && item.storage_path) {
      const url = await getSignedFileUrl(item.storage_path);

      if (url) {
        const image = document.createElement("img");

        image.src = url;
        image.alt = item.title;
        image.loading = "lazy";
        image.style.cssText = "width:100%;border-radius:10px;";

        card.appendChild(image);
      }
    }

    if (item.category === "videos" && item.storage_path) {
      const url = await getSignedFileUrl(item.storage_path);

      if (url) {
        const video = document.createElement("video");

        video.src = url;
        video.controls = true;
        video.style.width = "100%";

        card.appendChild(video);
      }
    }

    const favoriteId =
      item.storage_path || item.content_url || item.title;

    card.appendChild(createFavoriteButton(favoriteId));

    const url = getSafeUrl(item.content_url);

    if (url) {
      const link = document.createElement("a");

      link.href = url;
      link.textContent = "فتح المحتوى";
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      card.appendChild(link);
    }

    results.appendChild(card);
  }
}


// =================================
// الملف الشخصي
// =================================

async function loadUserProfile() {
  const name = getElement("profileName");
  const email = getElement("profileEmail");
  const count = getElement("profilePostsCount");
  const posts = getElement("profilePosts");

  if (!name || !email || !count || !posts) return;

  const user = await getCurrentUser();

  if (!user) {
    name.textContent = "ملفي الشخصي";
    email.textContent = "";
    count.textContent = "0";
    posts.textContent = "سجّل الدخول أولاً لعرض ملفك الشخصي.";

    const dialog = getElement("loginDialog");

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return;
  }

  name.textContent =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    "مستخدم HUSSEIN STORE";

  email.textContent = user.email || "";

  posts.textContent = "جارٍ تحميل محتوياتك...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,status,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Profile error:", error);
    posts.textContent = "تعذر تحميل المحتويات.";
    return;
  }

  const items = data || [];

  count.textContent = items.length;
  posts.replaceChildren();

  if (!items.length) {
    posts.textContent = "لم تنشر أي محتوى حتى الآن.";
    return;
  }

  items.forEach(item => {
    const card = createCard();

    card.style.marginBottom = "12px";

    const statusText = {
      approved: "✅ منشور",
      pending: "⏳ بانتظار المراجعة",
      rejected: "❌ مرفوض"
    };

    card.append(
      createTextElement("h3", item.title),
      createTextElement("p", item.description),
      createTextElement("small", statusText[item.status] || item.status)
    );

    posts.appendChild(card);
  });
}


// =================================
// التنقل بين الصفحات
// =================================

function showPage() {
  const page = location.hash.replace("#", "") || "home";

  const main = getElement("home");
  const header = document.querySelector("header");
  const footer = document.querySelector("footer");

  const isAdmin = page === "admin";
  const isHome = page === "home";

  if (main) main.style.display = isAdmin ? "none" : "";
  if (header) header.style.display = isAdmin ? "none" : "";
  if (footer) footer.style.display = isAdmin ? "none" : "";

  const pageElements = {
    games: getElement("gamesPage"),
    apps: getElement("appsPage"),
    photos: getElement("photosPage"),
    videos: getElement("videosPage"),
    favorites: getElement("favorites"),
    profile: getElement("profilePage"),
    admin: getElement("adminPage")
  };

  Object.entries(pageElements).forEach(([name, element]) => {
    if (element) {
      element.style.display = page === name ? "block" : "none";
    }
  });

  const categories = getElement("categories");
  const discover = document.querySelector(".discover");
  const upload = getElement("upload");

  if (categories) {
    categories.style.display = isHome ? "" : "none";
  }

  if (discover) {
    discover.style.display = isHome ? "" : "none";
  }

  if (upload) {
    upload.style.display =
      isHome || page === "upload" ? "" : "none";
  }

  if (page === "games") loadApprovedLinks("games");
  if (page === "apps") loadApprovedLinks("apps");
  if (page === "photos") loadApprovedImages();
  if (page === "videos") loadApprovedVideos();
  if (page === "favorites") loadFavorites();
  if (page === "profile") loadUserProfile();
  if (page === "admin") loadAdminDashboard();

  if (page === "upload") {
    upload?.scrollIntoView({ behavior: "smooth" });
  }
}

window.addEventListener("hashchange", showPage);


// =================================
// رابط الملف الشخصي ولوحة المدير
// =================================

function setupNavigationLinks() {
  const nav = document.querySelector("header nav");

  if (!nav) return;

  if (!getElement("profileLink")) {
    const link = document.createElement("a");

    link.id = "profileLink";
    link.href = "#profile";
    link.textContent = "👤 ملفي الشخصي";

    nav.appendChild(link);
  }

  if (!getElement("adminLink")) {
    const link = document.createElement("a");

    link.id = "adminLink";
    link.href = "#admin";
    link.textContent = "🛠️ لوحة المدير";

    nav.appendChild(link);
  }
}

function setupAdminDashboard() {
  setupNavigationLinks();
}


// =================================
// الإشعارات
// =================================

let notificationsConnected = false;

async function loadNotifications() {
  const count = getElement("notificationCount");
  const list = getElement("notificationsList");

  if (!count || !list) return;

  const { data, error } = await supabaseClient
    .from("notifications")
    .select("id,title,message,is_read,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Notifications error:", error.message);
    list.textContent = "تعذر تحميل الإشعارات.";
    return;
  }

  const notifications = data || [];
  const unread = notifications.filter(item => !item.is_read);

  count.textContent = unread.length;

  if (!notifications.length) {
    list.textContent = "لا توجد إشعارات حالياً.";
    return;
  }

  list.replaceChildren();

  notifications.forEach(item => {
    const notification = document.createElement("div");

    notification.style.cssText = `
      padding:10px;
      border-bottom:1px solid #ddd;
      cursor:pointer;
      background:${item.is_read ? "transparent" : "#e8f3ff"};
      color:#222;
    `;

    const title = createTextElement("strong", item.title);
    const message = createTextElement("p", item.message);

    notification.append(title, message);

    notification.addEventListener("click", async () => {
      if (item.is_read) return;

      const { error } = await supabaseClient
        .from("notifications")
        .update({ is_read: true })
        .eq("id", item.id);

      if (error) {
        console.error("Mark notification error:", error);
        return;
      }

      loadNotifications();
    });

    list.appendChild(notification);
  });
}

function setupNotifications() {
  const button = getElement("notificationButton");
  const panel = getElement("notificationPanel");

  if (!button || !panel) return;

  if (!notificationsConnected) {
    button.addEventListener("click", () => {
      const isHidden = panel.style.display === "none" ||
        getComputedStyle(panel).display === "none";

      panel.style.display = isHidden ? "block" : "none";

      if (isHidden) {
        loadNotifications();
      }
    });

    notificationsConnected = true;
  }

  loadNotifications();
}


// =================================
// التقييمات والتعليقات
// =================================

async function addReviewsSection(card, submissionId) {
  if (!card || !submissionId) return;

  const section = document.createElement("div");

  section.className = "reviews-section";
  section.style.cssText = `
    margin-top:15px;
    padding:12px;
    border-top:1px solid #ddd;
  `;

  const heading = createTextElement("h3", "⭐ التقييمات والتعليقات");
  const summary = createTextElement("p", "جارٍ تحميل التقييمات...");
  const reviewsList = document.createElement("div");

  const form = document.createElement("div");

  form.style.cssText = `
    display:grid;
    gap:8px;
    margin-top:12px;
  `;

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

  const submit = createTextElement("button", "إرسال التقييم");
  submit.type = "button";

  const message = document.createElement("p");

  form.append(rating, comment, submit, message);
  section.append(heading, summary, reviewsList, form);
  card.appendChild(section);

  async function loadReviews() {
    const { data, error } = await supabaseClient
      .from("reviews")
      .select("rating,comment,display_name,created_at")
      .eq("submission_id", submissionId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Reviews error:", error);
      summary.textContent = "تعذر تحميل التقييمات.";
      return;
    }

    const reviews = data || [];

    const average = reviews.length
      ? (
          reviews.reduce(
            (sum, review) => sum + Number(review.rating || 0),
            0
          ) / reviews.length
        ).toFixed(1)
      : "0";

    summary.textContent =
      `⭐ ${average} من 5 — ${reviews.length} تقييم`;

    reviewsList.replaceChildren();

    if (!reviews.length) {
      reviewsList.textContent = "لا توجد تعليقات حتى الآن.";
      return;
    }

    reviews.forEach(review => {
      const item = document.createElement("div");

      item.style.cssText = `
        padding:10px 0;
        border-bottom:1px solid #eee;
      `;

      const name = createTextElement(
        "strong",
        review.display_name || "مستخدم HUSSEIN STORE"
      );

      const stars = createTextElement(
        "strong",
        "⭐".repeat(Number(review.rating) || 0)
      );

      const text = createTextElement("p", review.comment || "");

      item.append(name, document.createElement("br"), stars, text);
      reviewsList.appendChild(item);
    });
  }

  submit.addEventListener("click", async () => {
    message.textContent = "";

    const user = await getCurrentUser();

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

    try {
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

      if (error) {
        console.error("Review save error:", error);
        message.textContent = "حدث خطأ أثناء إرسال التقييم.";
        return;
      }

      message.textContent = "تم حفظ تقييمك بنجاح!";
      comment.value = "";

      await loadReviews();
    } catch (error) {
      console.error(error);
      message.textContent = "حدث خطأ غير متوقع.";
    } finally {
      submit.disabled = false;
      submit.textContent = "إرسال التقييم";
    }
  });

  await loadReviews();
}


// =================================
// لوحة تحكم المدير
// =================================

async function loadAdminDashboard() {
  const adminPage = getElement("adminPage");
  const submissionsBox = getElement("adminSubmissions");

  if (!adminPage || !submissionsBox) return;

  const user = await getCurrentUser();

  if (!user || user.id !== ADMIN_USER_ID) {
    adminPage.style.display = "none";

    showMessage("هذه الصفحة مخصصة لمدير الموقع فقط.");

    location.hash = "#home";
    return;
  }

  adminPage.style.display = "block";
  submissionsBox.textContent = "جارٍ تحميل المنشورات...";

  await loadAdminUsers();

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,status,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin submissions error:", error);

    submissionsBox.textContent =
      "تعذر تحميل المنشورات: " + error.message;

    return;
  }

  const items = data || [];

  const total = getElement("adminTotal");
  const pending = getElement("adminPending");
  const approved = getElement("adminApproved");

  if (total) total.textContent = items.length;

  if (pending) {
    pending.textContent =
      items.filter(item => item.status === "pending").length;
  }

  if (approved) {
    approved.textContent =
      items.filter(item => item.status === "approved").length;
  }

  submissionsBox.replaceChildren();

  if (!items.length) {
    submissionsBox.textContent = "لا توجد منشورات حالياً.";
    return;
  }

  items.forEach(item => {
    const card = createCard();

    card.style.marginBottom = "12px";

    card.append(
      createTextElement("h3", item.title),
      createTextElement("p", item.description),
      createTextElement("p", "القسم: " + item.category),
      createTextElement("p", "الحالة: " + item.status)
    );

    if (item.status !== "approved") {
      const approve = createTextElement("button", "✅ موافقة");
      approve.type = "button";

      approve.addEventListener("click", async () => {
        approve.disabled = true;

        const { error } = await supabaseClient
          .from("submissions")
          .update({ status: "approved" })
          .eq("id", item.id);

        if (error) {
          showMessage("فشلت الموافقة: " + error.message);
          approve.disabled = false;
          return;
        }

        await loadAdminDashboard();
      });

      card.appendChild(approve);
    }

    if (item.status !== "rejected") {
      const reject = createTextElement("button", "❌ رفض");
      reject.type = "button";

      reject.addEventListener("click", async () => {
        if (!confirm("هل تريد رفض هذا المنشور؟")) return;

        reject.disabled = true;

        const { error } = await supabaseClient
          .from("submissions")
          .update({ status: "rejected" })
          .eq("id", item.id);

        if (error) {
          showMessage("فشل الرفض: " + error.message);
          reject.disabled = false;
          return;
        }

        await loadAdminDashboard();
      });

      card.appendChild(reject);
    }

    const remove = createTextElement("button", "🗑️ حذف");
    remove.type = "button";
    remove.style.marginRight = "8px";

    remove.addEventListener("click", async () => {
      if (!confirm("هل أنت متأكد من حذف المنشور نهائياً؟")) {
        return;
      }

      remove.disabled = true;

      const { error } = await supabaseClient
        .from("submissions")
        .delete()
        .eq("id", item.id);

      if (error) {
        showMessage("فشل الحذف: " + error.message);
        remove.disabled = false;
        return;
      }

      await loadAdminDashboard();
    });

    card.appendChild(remove);
    submissionsBox.appendChild(card);
  });
}


// =================================
// إدارة المستخدمين
// =================================

async function loadAdminUsers() {
  const box = getElement("adminUsers");
  const search = getElement("adminUserSearch");

  if (!box) return;

  const user = await getCurrentUser();

  if (!user || user.id !== ADMIN_USER_ID) {
    box.textContent = "غير مصرح لك بعرض المستخدمين.";
    return;
  }

  box.textContent = "جارٍ تحميل المستخدمين...";

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,email,display_name,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin users error:", error);

    box.textContent =
      "تعذر تحميل المستخدمين: " + error.message;

    return;
  }

  function renderUsers(query = "") {
    box.replaceChildren();

    const normalizedQuery = query.toLowerCase().trim();

    const users = (data || []).filter(item =>
      (item.email || "").toLowerCase().includes(normalizedQuery) ||
      (item.display_name || "").toLowerCase().includes(normalizedQuery)
    );

    if (!users.length) {
      box.textContent = "لا يوجد مستخدمون مطابقون.";
      return;
    }

    users.forEach(item => {
      const card = createCard();

      card.style.marginBottom = "12px";

      const date = item.created_at
        ? new Date(item.created_at).toLocaleDateString("ar-JO")
        : "غير متوفر";

      card.append(
        createTextElement(
          "h3",
          item.display_name || "مستخدم HUSSEIN STORE"
        ),
        createTextElement(
          "p",
          "📧 " + (item.email || "لا يوجد بريد")
        ),
        createTextElement(
          "p",
          "📅 تاريخ التسجيل: " + date
        )
      );

      box.appendChild(card);
    });
  }

  renderUsers(search?.value || "");

  if (search && !search.dataset.connected) {
    search.addEventListener("input", () => {
      renderUsers(search.value);
    });

    search.dataset.connected = "true";
  }
}


// =================================
// تشغيل الموقع
// =================================

setupNavigationLinks();

supabaseClient.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error("Session error:", error.message);
    return;
  }

  if (data.session) {
    setupNotifications();
    setupAdminDashboard();
  }
});

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" && session) {
    setupNotifications();
    setupAdminDashboard();
  }

  if (event === "SIGNED_OUT") {
    const panel = getElement("notificationPanel");

    if (panel) {
      panel.style.display = "none";
    }
  }
});

showPage();
