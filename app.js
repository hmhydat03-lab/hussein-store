
const SUPABASE_URL = "https://dkimvglwmgzmnmsplwbh.supabase.co";

const SUPABASE_KEY = "sb_publishable_X4ay8FxO-ZlI8-YYPr-qzA_8Urvqcjw";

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
// تسجيل الدخول وإنشاء حساب جديد

const loginBtn = document.getElementById("loginBtn");
const signupBtn = document.getElementById("signupBtn");
const authMessage = document.getElementById("authMessage");

if (!loginBtn || !signupBtn || !authMessage) {
  console.error("Login elements not found!");
} else {
function showAuthMessage(message) {
  authMessage.textContent = message;
}

signupBtn.addEventListener("click", async () => {
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;

  if (!email || !password) {
    showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور");
    return;
  }

  showAuthMessage("جاري إنشاء الحساب...");

  const { data, error } = await supabaseClient.auth.signUp({
    email: email,
    password: password
  });

  if (error) {
    showAuthMessage(error.message);
    return;
  }

  if (data.session) {
    showAuthMessage("تم إنشاء الحساب بنجاح!");
  } else {
    showAuthMessage("تم إنشاء الحساب! افحص بريدك الإلكتروني لتأكيد الحساب.");
  }
});

loginBtn.addEventListener("click", async () => {
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;

  if (!email || !password) {
    showAuthMessage("أدخل البريد الإلكتروني وكلمة المرور");
    return;
  }

  showAuthMessage("جاري تسجيل الدخول...");

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    showAuthMessage(error.message);
    return;
  }

  showAuthMessage("أهلاً بك! تم تسجيل الدخول بنجاح.");
});
  }
// إرسال المحتوى إلى قاعدة البيانات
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
  const uniqueName = `${Date.now()}-${safeName}`;
  filePath = `${user.id}/${uniqueName}`;

  const { error: uploadError } = await supabaseClient.storage
    .from("community-content")
    .upload(filePath, file, { upsert: false });

  if (uploadError) {
    alert("فشل رفع الملف: " + uploadError.message);
    return;
  }
} const { error } = await supabaseClient
      .from("submissions")
      .insert({
  title: title,
  description: description,
  category: category,
  content_url: contentUrl || null,
  storage_path: filePath,
  user_id: user.id,
  status: user.id === "b1880a75-2b76-4086-b5ac-39246dcf20d5" ? "approved" : "pending"
});
if (error) {
  alert("حدث خطأ أثناء الإرسال: " + error.message);
  return;
}

alert("تم نشر المحتوى بنجاح على HUSSEIN STORE.");
addContentForm.reset();
document.getElementById("notice").close();

  });
}   

async function loadApprovedImages() {
  const { data, error } = await supabaseClient
    .from("submissions")
    .select("title, description, storage_path")
    .eq("status", "approved")
    .eq("category", "photos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في جلب الصور:", error);
    return;
  }

  const section = document.createElement("section");
  section.id = "approvedImages";

  section.innerHTML = `
    <h2 style="text-align:center; margin-bottom:25px;">
      الصور المعتمدة
    </h2>
  `;

  section.style.padding = "30px 15px";

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns =
    "repeat(auto-fit, minmax(220px, 1fr))";
  grid.style.gap = "20px";
  grid.style.maxWidth = "1100px";
  grid.style.margin = "auto";

  for (const item of data) {
    if (!item.storage_path) continue;

    const { data: file, error: fileError } =
      await supabaseClient.storage
        .from("community-content")
        .createSignedUrl(item.storage_path, 3600);

    if (fileError) {
      console.error(fileError);
      continue;
    }

    const card = document.createElement("div");
    card.style.padding = "12px";
    card.style.borderRadius = "14px";
    card.style.background = "#ffffff";
    card.style.boxShadow = "0 3px 12px rgba(0,0,0,0.12)";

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

    const favoriteButton = createFavoriteButton(item.storage_path);
card.append(image, title, description, favoriteButton);
    grid.appendChild(card);
  }

  section.appendChild(grid);
 document.getElementById("approvedImages").appendChild(section);
}

loadApprovedImages();

async function loadApprovedLinks() {
  const { data, error } = await supabaseClient
    .from("submissions")
    .select("title, description, category, content_url")
    .eq("status", "approved")
    .in("category", ["games", "apps"])
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في جلب الألعاب والتطبيقات:", error);
    return;
  }

  const section = document.createElement("section");
  section.className = "section";
  section.style.padding = "25px 15px";

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
  grid.style.gap = "20px";

  for (const item of data) {
    const card = document.createElement("div");
    card.style.padding = "18px";
    card.style.borderRadius = "14px";
    card.style.background = "#fff";
    card.style.boxShadow = "0 3px 12px rgba(0,0,0,0.12)";

    const title = document.createElement("h3");
    title.textContent =
      (item.category === "games" ? "🎮 " : "📱 ") + item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

  const favoriteButton = createFavoriteButton(item.content_url || item.title);
card.append(title, description, favoriteButton);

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
      } catch (e) {
        console.error("رابط غير صالح:", item.content_url);
      }
    }

    grid.appendChild(card);
  }

  section.innerHTML = "<h2>الألعاب والتطبيقات المعتمدة</h2>";
  section.appendChild(grid);

  document.getElementById("approvedImages")
    .insertAdjacentElement("afterend", section);
}

loadApprovedLinks();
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
  const favorites = getFavorites();

  button.textContent = favorites.includes(itemId) ? "❤️" : "🤍";
  button.title = "إضافة إلى المفضلة";

  button.addEventListener("click", function () {
    toggleFavorite(itemId, button);
  });

  return button;
}
// عرض المحتويات المحفوظة في المفضلة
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

  const savedItems = data.filter(item =>
    favorites.includes(item.storage_path) ||
    favorites.includes(item.content_url || item.title)
  );

  if (savedItems.length === 0) {
    container.textContent = "لا توجد عناصر محفوظة حالياً.";
    return;
  }

  for (const item of savedItems) {
    const card = document.createElement("div");
    card.style.padding = "15px";
    card.style.margin = "12px 0";
    card.style.borderRadius = "12px";
    card.style.background = "#ffffff";
    card.style.color = "#222";
    card.style.boxShadow = "0 3px 12px rgba(0,0,0,0.12)";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const description = document.createElement("p");
    description.textContent = item.description || "";

    card.append(title, description);

    if (item.category === "photos" && item.storage_path) {
      const { data: file, error: fileError } =
        await supabaseClient.storage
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

window.addEventListener("hashchange", () => {
  if (location.hash === "#favorites") {
    loadFavorites();
  }
});

if (location.hash === "#favorites") {
  loadFavorites();
}
