// ========================================
// HUSSEIN STORE - Main JavaScript
// ========================================

const SUPABASE_URL = "https://dkimvglwmgzmnmsplwbh.supabase.co";
const SUPABASE_KEY = "sb_publishable_X4ay8FxO-ZlI8-YYPr-qzA_8Urvqcjw";

const ADMIN_USER_ID = "b1880a75-2b76-4086-b5ac-39246dcf20d5";
const STORAGE_BUCKET = "community-content";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("HUSSEIN STORE connected to Supabase!");


// ========================================
// أدوات عامة
// ========================================

const $ = id => document.getElementById(id);

function showMessage(message) {
  alert(message);
}

function textElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text || "";
  return element;
}

function safeUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch (error) {
    console.warn("Invalid URL");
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

function createCard() {
  const card = document.createElement("div");

  card.className = "content-card";

  card.style.cssText = `
    padding:15px;
    margin-bottom:15px;
    border-radius:14px;
    background:var(--card-bg, #fff);
    color:var(--card-color, #222);
    box-shadow:0 3px 12px rgba(0,0,0,.12);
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


// ========================================
// تسجيل الدخول وإنشاء الحساب
// ========================================

const loginBtn = $("loginBtn");
const signupBtn = $("signupBtn");
const authMessage = $("authMessage");

function showAuthMessage(message) {
  if (authMessage) {
    authMessage.textContent = message;
  }
}

if (signupBtn) {
  signupBtn.addEventListener("click", async () => {
    const email = $("authEmail")?.value.trim();
    const password = $("authPassword")?.value;

    if (!email || !password) {
      showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    if (password.length < 6) {
      showAuthMessage("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
      return;
    }

    signupBtn.disabled = true;
    showAuthMessage("جارٍ إنشاء الحساب...");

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
    const email = $("authEmail")?.value.trim();
    const password = $("authPassword")?.value;

    if (!email || !password) {
      showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور.");
      return;
    }

    loginBtn.disabled = true;
    showAuthMessage("جارٍ تسجيل الدخول...");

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

      const dialog = $("loginDialog");
      if (dialog?.open) dialog.close();

      const user = await getCurrentUser();

      await setupNavigationLinks(user);
      setupNotifications();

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


// ========================================
// إضافة المحتوى
// ========================================

const addContentForm = $("addContentForm");

if (addContentForm) {
  addContentForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = $("contentTitle")?.value.trim();
    const description = $("contentDescription")?.value.trim();
    const category = $("contentType")?.value;
    const contentUrl = $("contentUrl")?.value.trim();
    const file = $("contentFile")?.files?.[0] || null;

    if (!title || !description || !category) {
      showMessage("يرجى تعبئة الحقول المطلوبة.");
      return;
    }

    if (!["games", "apps", "photos", "videos"].includes(category)) {
      showMessage("نوع المحتوى غير صحيح.");
      return;
    }

    if (contentUrl && !safeUrl(contentUrl)) {
      showMessage("يرجى إدخال رابط صحيح يبدأ بـ https أو http.");
      return;
    }

    if (file && file.size > 50 * 1024 * 1024) {
      showMessage("حجم الملف أكبر من 50 ميجابايت.");
      return;
    }

    if (file && !["photos", "videos"].includes(category)) {
      showMessage("رفع الملفات متاح للصور والفيديوهات فقط.");
      return;
    }

    if (
      (category === "games" || category === "apps") &&
      !contentUrl
    ) {
      showMessage("أدخل رابط اللعبة أو التطبيق.");
      return;
    }

    if (
      (category === "photos" || category === "videos") &&
      !file && !contentUrl
    ) {
      showMessage("اختر ملفاً أو أدخل رابط المحتوى.");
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
        showMessage("يجب تسجيل الدخول أولاً.");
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
          : "تم إرسال المحتوى بنجاح، وهو بانتظار مراجعة المدير."
      );

      addContentForm.reset();

      const notice = $("notice");
      if (notice?.open) notice.close();

      location.hash = "#home";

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


// ========================================
// المفضلة
// ========================================

function getFavorites() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("husseinFavorites") || "[]"
    );

    return Array.isArray(saved) ? saved : [];

  } catch {
    return [];
  }
}

function saveFavorites(items) {
  localStorage.setItem(
    "husseinFavorites",
    JSON.stringify(items)
  );
}

function toggleFavorite(id, button) {
  let favorites = getFavorites();

  if (favorites.includes(id)) {
    favorites = favorites.filter(item => item !== id);
    button.textContent = "🤍";
    button.title = "إضافة إلى المفضلة";

  } else {
    favorites.push(id);
    button.textContent = "❤️";
    button.title = "إزالة من المفضلة";
  }

  saveFavorites(favorites);
}

function createFavoriteButton(id) {
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = getFavorites().includes(id) ? "❤️" : "🤍";
  button.title = "إضافة إلى المفضلة";

  button.addEventListener("click", () => {
    toggleFavorite(id, button);
  });

  return button;
}

function getFavoriteId(item) {
  return item.storage_path || item.content_url || item.title;
}


// ========================================
// عرض الألعاب والتطبيقات
// ========================================
// ========================================
// إحصائيات الموقع
// ========================================

async function loadSiteStats() {
  const { data, error } = await supabaseClient
    .from("submissions")
    .select("category")
    .eq("status", "approved");

  if (error) {
    console.error("Stats error:", error);
    return;
  }

  const posts = data || [];

  const games = posts.filter(item => item.category === "games").length;
  const apps = posts.filter(item => item.category === "apps").length;
  const media = posts.filter(item =>
    item.category === "photos" || item.category === "videos"
  ).length;

  $("totalPosts").textContent = posts.length;
  $("totalGames").textContent = games;
  $("totalApps").textContent = apps;
  $("totalMedia").textContent = media;
}
async function loadApprovedLinks(category) {
  const container = $(
    category === "games" ? "gamesList" : "appsList"
  );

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
    console.error(error);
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

    card.append(
      textElement(
        "h3",
        (category === "games" ? "🎮 " : "📱 ") + item.title
      ),
      textElement("p", item.description)
    );

    card.appendChild(createFavoriteButton(getFavoriteId(item)));

    const url = safeUrl(item.content_url);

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


// ========================================
// عرض الصور
// ========================================

async function loadApprovedImages() {
  const grid = createGrid($("photosList"));

  if (!grid) return;

  grid.textContent = "جارٍ تحميل الصور...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,storage_path,content_url")
    .eq("status", "approved")
    .eq("category", "photos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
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
      : safeUrl(item.content_url);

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
      textElement("h3", item.title),
      textElement("p", item.description),
      createFavoriteButton(getFavoriteId(item))
    );

    grid.appendChild(card);

    await addReviewsSection(card, item.id);
  }
}


// ========================================
// عرض الفيديوهات
// ========================================

async function loadApprovedVideos() {
  const grid = createGrid($("videosList"));

  if (!grid) return;

  grid.textContent = "جارٍ تحميل الفيديوهات...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,content_url,storage_path")
    .eq("status", "approved")
    .eq("category", "videos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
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
      textElement("h3", item.title),
      textElement("p", item.description)
    );

    const videoUrl = item.storage_path
      ? await getSignedFileUrl(item.storage_path)
      : safeUrl(item.content_url);

    if (videoUrl) {
      const video = document.createElement("video");

      video.src = videoUrl;
      video.controls = true;
      video.preload = "metadata";
      video.style.width = "100%";

      card.appendChild(video);
    }

    card.appendChild(createFavoriteButton(getFavoriteId(item)));

    grid.appendChild(card);

    await addReviewsSection(card, item.id);
  }
}


// ========================================
// عرض المفضلة
// ========================================

async function loadFavorites() {
  const container = $("favoritesList");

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
    console.error(error);
    container.textContent = "حدث خطأ أثناء تحميل المفضلة.";
    return;
  }

  const items = (data || []).filter(item =>
    favorites.includes(getFavoriteId(item))
  );

  container.replaceChildren();

  if (!items.length) {
    container.textContent = "لا توجد عناصر محفوظة حالياً.";
    return;
  }

  const grid = createGrid(container);

  for (const item of items) {
    const card = createCard();

    card.append(
      textElement("h3", item.title),
      textElement("p", item.description)
    );

    const fileUrl = item.storage_path
      ? await getSignedFileUrl(item.storage_path)
      : safeUrl(item.content_url);

    if (item.category === "photos" && fileUrl) {
      const image = document.createElement("img");

      image.src = fileUrl;
      image.alt = item.title;
      image.style.cssText = "width:100%;border-radius:10px;";

      card.appendChild(image);
    }

    if (item.category === "videos" && fileUrl) {
      const video = document.createElement("video");

      video.src = fileUrl;
      video.controls = true;
      video.style.width = "100%";

      card.appendChild(video);
    }

    if (
      (item.category === "games" || item.category === "apps") &&
      fileUrl
    ) {
      const link = document.createElement("a");

      link.href = fileUrl;
      link.textContent = "فتح المحتوى";
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      card.appendChild(link);
    }

    card.appendChild(createFavoriteButton(getFavoriteId(item)));

    grid.appendChild(card);
  }
}


// ========================================
// البحث
// ========================================

let searchRequestNumber = 0;

async function filterCards() {
  const search = $("search");
  const results = $("results");
  const empty = $("empty");

  if (!search || !results || !empty) return;

  const query = search.value.trim();
  const requestId = ++searchRequestNumber;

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

  if (requestId !== searchRequestNumber) return;

  if (error) {
    console.error(error);
    results.textContent = "حدث خطأ أثناء البحث.";
    return;
  }

  results.replaceChildren();

  if (!data?.length) {
    results.textContent = "لا توجد نتائج مطابقة.";
    return;
  }

  for (const item of data) {
    if (requestId !== searchRequestNumber) return;

    const card = createCard();

    card.append(
      textElement("h3", item.title),
      textElement("p", item.description)
    );

    const fileUrl = item.storage_path
      ? await getSignedFileUrl(item.storage_path)
      : safeUrl(item.content_url);

    if (item.category === "photos" && fileUrl) {
      const image = document.createElement("img");

      image.src = fileUrl;
      image.alt = item.title;
      image.style.width = "100%";

      card.appendChild(image);
    }

    if (item.category === "videos" && fileUrl) {
      const video = document.createElement("video");

      video.src = fileUrl;
      video.controls = true;
      video.style.width = "100%";

      card.appendChild(video);
    }

    if (
      (item.category === "games" || item.category === "apps") &&
      fileUrl
    ) {
      const link = document.createElement("a");

      link.href = fileUrl;
      link.textContent = "فتح المحتوى";
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      card.appendChild(link);
    }

    card.appendChild(createFavoriteButton(getFavoriteId(item)));

    results.appendChild(card);
  }
}


// ========================================
// الملف الشخصي
// ========================================

async function loadUserProfile() {
  const name = $("profileName");
  const email = $("profileEmail");
  const count = $("profilePostsCount");
  const posts = $("profilePosts");

  if (!name || !email || !count || !posts) return;

  const user = await getCurrentUser();

  if (!user) {
    name.textContent = "ملفي الشخصي";
    email.textContent = "";
    count.textContent = "0";
    posts.textContent = "سجّل الدخول أولاً لعرض ملفك الشخصي.";

    const dialog = $("loginDialog");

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
  // تعديل الاسم الشخصي
const editNameInput = $("editProfileName");
const saveNameButton = $("saveProfileName");
const nameMessage = $("profileNameMessage");

if (editNameInput && saveNameButton) {
  editNameInput.value = name.textContent;

  saveNameButton.onclick = async function () {
    const newName = editNameInput.value.trim();

    if (!newName) {
      nameMessage.textContent = "اكتب الاسم أولاً.";
      return;
    }

    saveNameButton.disabled = true;
    nameMessage.textContent = "جارٍ حفظ الاسم...";

    const { error } = await supabaseClient.auth.updateUser({
      data: { full_name: newName }
    });

    saveNameButton.disabled = false;

    if (error) {
      nameMessage.textContent = "تعذر حفظ الاسم.";
      return;
    }

    name.textContent = newName;
    nameMessage.textContent = "تم تحديث الاسم بنجاح!";
  };
}
  // عدد المفضلة
const favoritesCount = $("profileFavoritesCount");

if (favoritesCount) {
  const favorites = JSON.parse(
    localStorage.getItem("husseinFavorites") || "[]"
  );

  favoritesCount.textContent = favorites.length;
}
  // تحميل الصورة الشخصية
const avatarImage = $("profileAvatarImage");
const avatarIcon = $("profileAvatarIcon");
const avatarUpload = $("avatarUpload");

if (avatarImage && avatarIcon) {
  const savedAvatar = user.user_metadata?.avatar_url;

  if (savedAvatar) {
    avatarImage.src = savedAvatar;
    avatarImage.style.display = "block";
    avatarIcon.style.display = "none";
  } else {
    avatarImage.style.display = "none";
    avatarIcon.style.display = "block";
  }
}

// رفع صورة شخصية جديدة
if (avatarUpload) {
  avatarUpload.onchange = async function () {
    const file = avatarUpload.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("اختار صورة فقط.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("حجم الصورة يجب أن يكون أقل من 5 ميجابايت.");
      return;
    }

    const extension = file.name.split(".").pop().toLowerCase();
    const filePath = `${user.id}/${Date.now()}.${extension}`;

    const { error: uploadError } = await supabaseClient
      .storage
      .from("avatars")
      .upload(filePath, file, {
        contentType: file.type
      });

    if (uploadError) {
      alert("تعذر رفع الصورة: " + uploadError.message);
      return;
    }

    const { data: publicData } = supabaseClient
      .storage
      .from("avatars")
      .getPublicUrl(filePath);

    const avatarUrl = publicData.publicUrl;

    const { error: updateError } = await supabaseClient.auth.updateUser({
      data: { avatar_url: avatarUrl }
    });

    if (updateError) {
      alert("تعذر حفظ الصورة في الحساب: " + updateError.message);
      return;
    }

    avatarImage.src = avatarUrl;
    avatarImage.style.display = "block";
    avatarIcon.style.display = "none";

    alert("تم تحديث صورتك الشخصية بنجاح!");
  };
}
  posts.textContent = "جارٍ تحميل محتوياتك...";

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id,title,description,category,status,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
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

    const statuses = {
      approved: "✅ منشور",
      pending: "⏳ بانتظار المراجعة",
      rejected: "❌ مرفوض"
    };

    card.append(
      textElement("h3", item.title),
      textElement("p", item.description),
      textElement("small", statuses[item.status] || item.status)
    );

    posts.appendChild(card);
  });
}


// ========================================
// رابط الملف الشخصي ولوحة المدير
// ========================================

async function setupNavigationLinks(user = null) {
  const nav = document.querySelector("header nav");

  if (!nav) return;

  if (!user) {
    user = await getCurrentUser();
  }

  let profileLink = $("profileLink");
  let adminLink = $("adminLink");

  if (user) {
    if (!profileLink) {
      profileLink = document.createElement("a");
      profileLink.id = "profileLink";
      profileLink.href = "#profile";
      profileLink.textContent = "👤 ملفي الشخصي";
      nav.appendChild(profileLink);
    }
  } else if (profileLink) {
    profileLink.remove();
  }

  if (user && user.id === ADMIN_USER_ID) {
    if (!adminLink) {
      adminLink = document.createElement("a");
      adminLink.id = "adminLink";
      adminLink.href = "#admin";
      adminLink.textContent = "🛠️ لوحة المدير";
      nav.appendChild(adminLink);
    }
  } else if (adminLink) {
    adminLink.remove();
  }
}


// ========================================
// الإشعارات
// ========================================

let notificationsConnected = false;

async function loadNotifications() {
  const count = $("notificationCount");
  const list = $("notificationsList");

  if (!count || !list) return;

  const user = await getCurrentUser();

  if (!user) {
    count.textContent = "0";
    list.textContent = "سجّل الدخول لعرض إشعاراتك.";
    return;
  }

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

    notification.append(
      textElement("strong", item.title),
      textElement("p", item.message)
    );

    notification.addEventListener("click", async () => {
      if (item.is_read) return;

      const { error } = await supabaseClient
        .from("notifications")
        .update({ is_read: true })
        .eq("id", item.id);

      if (error) {
        console.error(error);
        return;
      }

      loadNotifications();
    });

    list.appendChild(notification);
  });
}

function setupNotifications() {
  const button = $("notificationButton");
  const panel = $("notificationPanel");

  if (!button || !panel) return;

  if (!notificationsConnected) {
    button.addEventListener("click", () => {
      const hidden =
        getComputedStyle(panel).display === "none";

      panel.style.display = hidden ? "block" : "none";

      if (hidden) {
        loadNotifications();
      }
    });

    notificationsConnected = true;
  }

  loadNotifications();
}


// ========================================
// التقييمات والتعليقات
// ========================================

async function addReviewsSection(card, submissionId) {
  if (!card || !submissionId) return;

  const section = document.createElement("div");

  section.className = "reviews-section";

  section.style.cssText = `
    margin-top:15px;
    padding:12px;
    border-top:1px solid #ddd;
  `;

  const heading = textElement("h3", "⭐ التقييمات والتعليقات");
  const summary = textElement("p", "جارٍ تحميل التقييمات...");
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

  const submit = textElement("button", "إرسال التقييم");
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
            (sum, item) => sum + Number(item.rating || 0),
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

      item.append(
        textElement(
          "strong",
          review.display_name || "مستخدم HUSSEIN STORE"
        ),
        textElement(
          "p",
          "⭐".repeat(Number(review.rating) || 0)
        ),
        textElement("p", review.comment || "")
      );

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
        console.error(error);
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


// ========================================
// لوحة تحكم المدير
// ========================================

async function loadAdminDashboard() {
  const adminPage = $("adminPage");
  const submissionsBox = $("adminSubmissions");

  if (!adminPage || !submissionsBox) return;

  // إخفاء اللوحة قبل التحقق من الصلاحية
  adminPage.style.display = "block";
adminPage.style.visibility = "visible";
adminPage.style.minHeight = "100vh";
adminPage.style.background = "#f5f7fb";
adminPage.style.color = "#202534";

  const user = await getCurrentUser();

  if (!user || user.id !== ADMIN_USER_ID) {
    showMessage("هذه الصفحة مخصصة لمدير الموقع فقط.");

    location.hash = "#home";
    return;
  }

  adminPage.style.display = "block";
  submissionsBox.textContent = "جارٍ تحميل المنشورات...";

  await loadAdminUsers();
  await loadAdminMarketplaceListings();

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

  if ($("adminTotal")) {
    $("adminTotal").textContent = items.length;
  }

  if ($("adminPending")) {
    $("adminPending").textContent =
      items.filter(item => item.status === "pending").length;
  }

  if ($("adminApproved")) {
    $("adminApproved").textContent =
      items.filter(item => item.status === "approved").length;
  }

  submissionsBox.replaceChildren();

  if (!items.length) {
    submissionsBox.textContent = "لا توجد منشورات حالياً.";
    return;
  }

  items.forEach(item => {
    const card = createCard();

    card.append(
      textElement("h3", item.title),
      textElement("p", item.description),
      textElement("p", "القسم: " + item.category),
      textElement("p", "الحالة: " + item.status)
    );

    if (item.status !== "approved") {
      const approve = textElement("button", "✅ موافقة");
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
      const reject = textElement("button", "❌ رفض");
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

    const remove = textElement("button", "🗑️ حذف");
    remove.type = "button";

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


// ========================================
// إدارة المستخدمين
// ========================================

async function loadAdminUsers() {
  const box = $("adminUsers");
  const search = $("adminUserSearch");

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

    const normalized = query.toLowerCase().trim();

    const users = (data || []).filter(item =>
      (item.email || "").toLowerCase().includes(normalized) ||
      (item.display_name || "").toLowerCase().includes(normalized)
    );

    if (!users.length) {
      box.textContent = "لا يوجد مستخدمون مطابقون.";
      return;
    }

    users.forEach(item => {
      const card = createCard();

      const date = item.created_at
        ? new Date(item.created_at).toLocaleDateString("ar-JO")
        : "غير متوفر";

      card.append(
        textElement(
          "h3",
          item.display_name || "مستخدم HUSSEIN STORE"
        ),
        textElement(
          "p",
          "📧 " + (item.email || "لا يوجد بريد")
        ),
        textElement(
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


// ========================================
// التنقل بين صفحات الموقع
// ========================================

let currentPage = "";

async function showPage() {
  const page = location.hash.replace("#", "") || "home";

  if (page === currentPage && page !== "admin") return;

  currentPage = page;

  const main = $("home");
  const header = document.querySelector("header");
  const footer = document.querySelector("footer");
  const adminPage = $("adminPage");

  const isAdmin = page === "admin";
  const isHome = page === "home";

  // التحقق من المدير قبل إخفاء المتجر
  if (isAdmin) {
    const user = await getCurrentUser();

    if (!user || user.id !== ADMIN_USER_ID) {
      showMessage("هذه الصفحة مخصصة لمدير الموقع فقط.");
      currentPage = "";
      location.hash = "#home";
      return;
    }
  }

  const pageElements = {
  games: $("gamesPage"),
  apps: $("appsPage"),
  photos: $("photosPage"),
  videos: $("videosPage"),
  favorites: $("favorites"),
  profile: $("profilePage"),
  marketplace: $("marketplacePage")
};

  Object.values(pageElements).forEach(element => {
    if (element) element.style.display = "none";
  });

  if (adminPage) adminPage.style.display = "none";

  const categories = $("categories");
  const discover = document.querySelector(".discover");
  const upload = $("upload");
  const hero = document.querySelector(".hero");

  if (header) header.style.display = isAdmin ? "none" : "";
  if (footer) footer.style.display = isAdmin ? "none" : "";
  if (main) main.style.display = isAdmin ? "none" : "";

  if (isAdmin) {
    await loadAdminDashboard();
    return;
  }

  if (categories) categories.style.display = isHome ? "" : "none";
  if (discover) discover.style.display = isHome ? "" : "none";
  if (hero) hero.style.display = isHome ? "" : "none";

  if (upload) {
    upload.style.display =
      isHome || page === "upload" ? "" : "none";
  }

  if (pageElements[page]) {
    pageElements[page].style.display = "block";
  }

  if (page === "games") loadApprovedLinks("games");
if (page === "apps") loadApprovedLinks("apps");
if (page === "photos") loadApprovedImages();
if (page === "videos") loadApprovedVideos();
if (page === "favorites") loadFavorites();
if (page === "profile") loadUserProfile();
if (page === "marketplace") loadMarketplaceListings();

if (page === "home") loadSiteStats();
  if (page === "upload") {
    upload?.scrollIntoView({ behavior: "smooth" });
  }
}
window.addEventListener("hashchange", showPage);


// ========================================
// تشغيل الموقع
// ========================================

async function initializeStore() {
  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
      console.error("Session error:", error.message);
    }

    const user = data?.session?.user || null;

    await setupNavigationLinks(user);

    if (user) {
      setupNotifications();
    }

    await showPage();

  } catch (error) {
    console.error("Initialization error:", error);
  }
}

supabaseClient.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN") {
    setTimeout(async () => {
      await setupNavigationLinks(session?.user || null);
      setupNotifications();
    }, 0);
  }

  if (event === "SIGNED_OUT") {
    setTimeout(async () => {
      await setupNavigationLinks(null);

      const panel = $("notificationPanel");
      if (panel) panel.style.display = "none";

      if (location.hash === "#admin" || location.hash === "#profile") {
        location.hash = "#home";
      }
    }, 0);
  }
});

initializeStore();
// ========================================
// HUSSEIN STORE - MARKETPLACE
// ========================================

// عرض المنتجات والخدمات
async function loadMarketplaceListings() {
  const container = $("marketplaceListings");

  if (!container) return;

  container.textContent = "جارٍ تحميل العروض...";

  const { data, error } = await supabaseClient
    .from("marketplace_listings")
    .select("*")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Marketplace error:", error);
    container.textContent = "تعذر تحميل العروض حالياً.";
    return;
  }

  container.replaceChildren();

  if (!data || data.length === 0) {
    container.textContent = "لا توجد عروض متاحة حالياً.";
    return;
  }

  data.forEach(item => {
    const card = createCard();

    const types = {
      product: "منتج حقيقي",
      digital: "منتج رقمي",
      service: "خدمة"
    };

  if (item.image_url) {
  const image = document.createElement("img");

  image.src = item.image_url;
  image.alt = item.title;
  image.style.width = "100%";
  image.style.height = "200px";
  image.style.objectFit = "cover";
  image.style.borderRadius = "12px";
  image.style.marginBottom = "12px";

  card.appendChild(image);
}

card.append(
  textElement("h3", item.title),
  textElement("p", item.description || ""),
  textElement("p", types[item.listing_type] || "عرض"),
  textElement(
    "strong",
    Number(item.price).toFixed(2) + " دينار أردني"
  )
);
    );

    container.appendChild(card);
  });
}

// إظهار نموذج البائع
const showSellerForm = $("showSellerForm");
const sellerFormContainer = $("sellerFormContainer");

if (showSellerForm && sellerFormContainer) {
  showSellerForm.onclick = () => {
    const isHidden = sellerFormContainer.style.display === "none";
    sellerFormContainer.style.display = isHidden ? "block" : "none";
  };
}

// استقبال عرض جديد
const sellerListingForm = $("sellerListingForm");

if (sellerListingForm) {
  sellerListingForm.onsubmit = async function (event) {
    event.preventDefault();

    const user = await getCurrentUser();

    if (!user) {
      alert("سجّل الدخول أولاً لإضافة عرض.");
      return;
    }

    const title = $("listingTitle").value.trim();
    const description = $("listingDescription").value.trim();
    const price = Number($("listingPrice").value);
    const listingType = $("listingType").value;
    const message = $("listingMessage");

    if (!title || !description || !listingType || !Number.isFinite(price) || price < 0) {
      message.textContent = "تأكد من تعبئة جميع البيانات بشكل صحيح.";
      return;
    }

    const submitButton = sellerListingForm.querySelector(
      'button[type="submit"]'
    );

   submitButton.disabled = true;
message.textContent = "جارٍ إرسال العرض للمراجعة...";

const imageFile = $("listingImage")?.files?.[0] || null;
let imageUrl = null;

if (imageFile) {
  if (!imageFile.type.startsWith("image/")) {
    message.textContent = "الملف يجب أن يكون صورة.";
    submitButton.disabled = false;
    return;
  }

  if (imageFile.size > 5 * 1024 * 1024) {
    message.textContent = "حجم الصورة يجب ألا يتجاوز 5 ميجابايت.";
    submitButton.disabled = false;
    return;
  }

  const extension = imageFile.name.split(".").pop().toLowerCase();
  const filePath =
    user.id + "/marketplace/" + Date.now() + "." + extension;

  message.textContent = "جارٍ رفع الصورة...";

  const { error: uploadError } = await supabaseClient
    .storage
    .from("community-content")
    .upload(filePath, imageFile);

  if (uploadError) {
    message.textContent = "فشل رفع الصورة: " + uploadError.message;
    submitButton.disabled = false;
    return;
  }

  const { data: publicData } = supabaseClient
    .storage
    .from("community-content")
    .getPublicUrl(filePath);

  imageUrl = publicData.publicUrl;
}

const { error } = await supabaseClient
  .from("marketplace_listings")
  .insert({
    seller_id: user.id,
    title,
    description,
    price,
    listing_type: listingType,
    image_url: imageUrl,
    status: "pending"
  });

submitButton.disabled = false;

if (error) {
  console.error("Listing error:", error);
  message.textContent = "تعذر إرسال العرض: " + error.message;
  return;
}

sellerListingForm.reset();
message.textContent = "تم إرسال العرض! بانتظار موافقة المدير.";

alert("تم إرسال عرضك للمراجعة بنجاح!");
  };
}
// ========================================
// إدارة عروض السوق - المدير
// ========================================

async function loadAdminMarketplaceListings() {
  const box = $("adminMarketplaceListings");

  if (!box) return;

  const user = await getCurrentUser();

  if (!user || user.id !== ADMIN_USER_ID) {
    box.textContent = "غير مصرح لك بإدارة عروض السوق.";
    return;
  }

  box.textContent = "جارٍ تحميل عروض السوق...";

  const { data, error } = await supabaseClient
    .from("marketplace_listings")
    .select("id,title,description,price,listing_type,status,seller_id,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    box.textContent = "تعذر تحميل عروض السوق: " + error.message;
    return;
    // تحديث إحصائيات السوق
const listings = data || [];

if ($("marketTotal")) {
  $("marketTotal").textContent = listings.length;
}

if ($("marketPending")) {
  $("marketPending").textContent =
    listings.filter(item => item.status === "pending").length;
}

if ($("marketApproved")) {
  $("marketApproved").textContent =
    listings.filter(item => item.status === "approved").length;
}

if ($("marketRejected")) {
  $("marketRejected").textContent =
    listings.filter(item => item.status === "rejected").length;
}
  }

  box.replaceChildren();

  if (!data || data.length === 0) {
    box.textContent = "لا توجد عروض في السوق حالياً.";
    return;
  }

  const types = {
    product: "منتج حقيقي",
    digital: "منتج رقمي",
    service: "خدمة"
  };

  data.forEach(item => {
    const card = createCard();

    card.append(
      textElement("h3", item.title),
      textElement("p", item.description || ""),
      textElement("p", "النوع: " + (types[item.listing_type] || "عرض")),
      textElement("p", "السعر: " + Number(item.price).toFixed(2) + " دينار أردني"),
      textElement("p", "الحالة: " + item.status)
    );

    if (item.status !== "approved") {
      const approve = textElement("button", "✅ موافقة");
      approve.type = "button";

      approve.addEventListener("click", async () => {
        approve.disabled = true;

        const { error } = await supabaseClient
          .from("marketplace_listings")
          .update({ status: "approved" })
          .eq("id", item.id);

        if (error) {
          showMessage("فشلت الموافقة: " + error.message);
          approve.disabled = false;
          return;
        }

        await loadAdminMarketplaceListings();
      });

      card.appendChild(approve);
    }

    if (item.status !== "rejected") {
      const reject = textElement("button", "❌ رفض");
      reject.type = "button";

      reject.addEventListener("click", async () => {
        if (!confirm("هل تريد رفض هذا العرض؟")) return;

        reject.disabled = true;

        const { error } = await supabaseClient
          .from("marketplace_listings")
          .update({ status: "rejected" })
          .eq("id", item.id);

        if (error) {
          showMessage("فشل الرفض: " + error.message);
          reject.disabled = false;
          return;
        }

        await loadAdminMarketplaceListings();
      });

      card.appendChild(reject);
    }

    const remove = textElement("button", "🗑️ حذف");

    remove.addEventListener("click", async () => {
      if (!confirm("هل تريد حذف هذا العرض نهائياً؟")) return;

      remove.disabled = true;

      const { error } = await supabaseClient
        .from("marketplace_listings")
        .delete()
        .eq("id", item.id);

      if (error) {
        showMessage("فشل الحذف: " + error.message);
        remove.disabled = false;
        return;
      }

      await loadAdminMarketplaceListings();
    });

    card.appendChild(remove);
    box.appendChild(card);
  });
}
