
const SUPABASE_URL = "https://dkimvglwmgzmnmsplwbh.supabase.co";

// ضع هنا نفس قيمة SUPABASE_KEY الموجودة في ملفك الحالي
const SUPABASE_KEY = "ضع_مفتاحك_الحالي_هنا";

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
// نظام المفضلة ❤️
// =================================

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem("husseinFavorites") || "[]");
  } catch (error) {
    return [];
  }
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

  localStorage.setItem("husseinFavorites", JSON.stringify(favorites));
}

function createFavoriteButton(itemId) {
  const button = document.createElement("button");
  const favorites = getFavorites();

  button.type = "button";
  button.textContent = favorites.includes(itemId) ? "❤️" : "🤍";
  button.title = "إضافة إلى المفضلة";
  button.style.fontSize = "22px";
  button.style.marginTop = "10px";
  button.style.cursor = "pointer";

  button.addEventListener("click", function () {
    toggleFavorite(itemId, button);
  });

  return button;
}

// =================================
// تسجيل الدخول وإنشاء حساب
// =================================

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
      email,
      password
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

// =================================
// إرسال المحتوى إلى قاعدة البيانات
// =================================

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
    }

    const { error } = await supabaseClient
      .from("submissions")
      .insert({
        title: title,
        description: description,
        category: category,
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
    if (notice && typeof notice.close === "function") {
      notice.close();
    }
  });
}

// =================================
// عرض الصور المعتمدة
// =================================

async function loadApprovedImages() {
  const container = document.getElementById("approvedImages");

  if (!container) {
    console.error("عنصر approvedImages غير موجود في الصفحة!");
    return;
  }

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id, title, description, storage_path")
    .eq("status", "approved")
    .eq("category", "photos")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في جلب الصور:", error);
    return;
  }

  container.innerHTML = "";

  const heading = document.createElement("h2");
  heading.textContent = "الصور المعتمدة";
  heading.style.textAlign = "center";
  heading.style.marginBottom = "25px";

  container.appendChild(heading);

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
  grid.style.gap = "20px";
  grid.style.maxWidth = "1100px";
  grid.style.margin = "auto";
  grid.style.padding = "0 15px 30px";

  if (!data || data.length === 0) {
    const message = document.createElement("p");
    message.textContent = "لا توجد صور معتمدة حالياً.";
    message.style.textAlign = "center";
    container.appendChild(message);
    return;
  }

  for (const item of data) {
    if (!item.storage_path) continue;

    const { data: file, error: fileError } =
      await supabaseClient.storage
        .from("community-content")
        .createSignedUrl(item.storage_path, 3600);

    if (fileError) {
      console.error("خطأ في رابط الصورة:", fileError);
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

    const favoriteButton = createFavoriteButton(item.id);

    card.append(image, title, description, favoriteButton);

    // السطر الذي كان ناقصاً وتسبب باختفاء الصور
    grid.appendChild(card);
  }

  container.appendChild(grid);
}

loadApprovedImages();

// =================================
// عرض الألعاب والتطبيقات المعتمدة
// =================================

async function loadApprovedLinks() {
  const imageContainer = document.getElementById("approvedImages");

  const { data, error } = await supabaseClient
    .from("submissions")
    .select("id, title, description, category, content_url")
    .eq("status", "approved")
    .in("category", ["games", "apps"])
    .order("created_at", { ascending: false });

  if (error) {
    console.error("خطأ في جلب الألعاب والتطبيقات:", error);
    return;
  }

  if (!imageContainer) {
    console.error("عنصر approvedImages غير موجود!");
    return;
  }

  const oldSection = document.getElementById("approvedLinksSection");
  if (oldSection) oldSection.remove();

  const section = document.createElement("section");
  section.id = "approvedLinksSection";
  section.className = "section";
  section.style.padding = "25px 15px";

  const heading = document.createElement("h2");
  heading.textContent = "الألعاب والتطبيقات المعتمدة";
  section.appendChild(heading);

  const grid = document.createElement("div");
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "repeat(auto-fit, minmax(220px, 1fr))";
  grid.style.gap = "20px";

  for (const item of (data || [])) {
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

    card.append(title, description);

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

    const favoriteButton = createFavoriteButton(item.id);
    card.appendChild(favoriteButton);

    grid.appendChild(card);
  }

  section.appendChild(grid);
  imageContainer.insertAdjacentElement("afterend", section);
}

loadApprovedLinks();
