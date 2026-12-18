import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js";

// ==========================================
// 1. FIREBASE CONFIGURATION
// ==========================================

  const firebaseConfig = {
  apiKey: "AIzaSyAnug8nfG5S5Z4vUoeJA1jStP4bX8f6o8w",
  authDomain: "webnatal.firebaseapp.com",
  projectId: "webnatal",
  storageBucket: "webnatal.firebasestorage.app",
  messagingSenderId: "575416284266",
  appId: "1:575416284266:web:e6549a85b5f21050788613",
  measurementId: "G-8Q6J9KKWC3"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// GANTI DENGAN UID OWNER KAMU
const OWNER_UID = "MASUKKAN_UID_OWNER";

const $ = (id) => document.getElementById(id);

// ==========================================
// 2. NAVIGASI HALAMAN
// ==========================================

function showVisitor() {
  $("visitorPage").style.display = "block";
  $("ownerAccess").style.display = "block";
  $("ownerLogin").style.display = "none";
  $("ownerPanel").style.display = "none";
}

function showLogin() {
  $("visitorPage").style.display = "none";
  $("ownerAccess").style.display = "none";
  $("ownerLogin").style.display = "block";
  $("ownerPanel").style.display = "none";
}

function showDashboard() {
  $("visitorPage").style.display = "none";
  $("ownerAccess").style.display = "none";
  $("ownerLogin").style.display = "none";
  $("ownerPanel").style.display = "block";
}

// ==========================================
// 3. OWNER LOGIN
// ==========================================

$("showOwnerLogin").addEventListener("click", () => {
  showLogin();
});

$("backToVisitor").addEventListener("click", () => {
  showVisitor();
});

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = $("ownerEmail").value.trim();
  const password = $("ownerPassword").value;

  $("loginMessage").textContent = "Sedang masuk...";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (result.user.uid !== OWNER_UID) {
      await signOut(auth);
      $("loginMessage").textContent =
        "Akun ini bukan akun Owner!";
      return;
    }

    $("loginMessage").textContent = "Login berhasil!";

  } catch (error) {
    console.error(error);
    $("loginMessage").textContent =
      "Login gagal: " + error.message;
  }
});

// ==========================================
// 4. AUTHENTICATION
// ==========================================

onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === OWNER_UID) {
    showDashboard();

    await loadSettings();
    await loadLetters();

  } else {
    if (user) {
      await signOut(auth);
    }

    showVisitor();
  }
});

// ==========================================
// 5. LOGOUT
// ==========================================

$("logoutBtn").addEventListener("click", async () => {
  try {
    await signOut(auth);
    showVisitor();
  } catch (error) {
    alert("Logout gagal: " + error.message);
  }
});

// ==========================================
// 6. LOAD SETTINGS
// ==========================================

async function loadSettings() {
  try {
    const snapshot = await getDoc(
      doc(db, "site", "settings")
    );

    if (!snapshot.exists()) return;

    const data = snapshot.data();

    // Konten pengunjung
    $("siteTitle").textContent =
      data.title || "A Little Christmas Sanctuary 🎄";

    $("siteDescription").textContent =
      data.description || "Welcome to our little Christmas sanctuary.";

    $("welcomeText").textContent =
      data.welcomeText || "";

    $("reminderText").textContent =
      data.reminder || "Reminder belum ditulis oleh pemilik.";

    // Foto utama
    if (data.photoURL) {
      $("mainPhoto").src = data.photoURL;
      $("mainPhoto").classList.remove("hidden");
      $("photoPlaceholder").style.display = "none";
    }

    // Mini game
    $("gameQuestion").textContent =
      data.gameQuestion || "Pertanyaan belum dibuat oleh pemilik.";

    renderGameOptions(data.options || []);

    // Form Owner
    $("editTitle").value = data.title || "";
    $("editDescription").value = data.description || "";
    $("editWelcome").value = data.welcomeText || "";
    $("editReminder").value = data.reminder || "";

    $("editQuestion").value = data.gameQuestion || "";
    $("editCorrectAnswer").value = data.correctAnswer || "";

    $("editOptions").value =
      (data.options || []).join("\n");

  } catch (error) {
    console.error("Gagal memuat settings:", error);
  }
}

// ==========================================
// 7. MINI GAME
// ==========================================

function renderGameOptions(options) {
  const container = $("gameOptions");

  container.innerHTML = "";

  options.forEach((option) => {
    const button = document.createElement("button");

    button.textContent = option;

    button.addEventListener("click", async () => {
      const snapshot = await getDoc(
        doc(db, "site", "settings")
      );

      if (!snapshot.exists()) return;

      const correctAnswer = snapshot.data().correctAnswer;

      if (option.trim().toLowerCase() ===
          String(correctAnswer || "").trim().toLowerCase()) {

        $("gameFeedback").textContent =
          "🎉 Benar! Selamat, jawaban kamu tepat!";

      } else {
        $("gameFeedback").textContent =
          "🎄 Belum tepat. Coba lagi!";
      }
    });

    container.appendChild(button);
  });
}

// ==========================================
// 8. SAVE WEBSITE SETTINGS
// ==========================================

$("saveSettingsBtn").addEventListener("click", async () => {
  try {
    $("ownerMessage").textContent =
      "Sedang menyimpan...";

    let photoURL = "";

    const file = $("editPhoto").files[0];

    // Upload foto
    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("File harus berupa gambar.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran foto maksimal 5 MB.");
        return;
      }

      const imageRef = ref(
        storage,
        "site-images/" + Date.now() + "-" + file.name
      );

      await uploadBytes(imageRef, file);

      photoURL = await getDownloadURL(imageRef);
    }

    const options = $("editOptions").value
      .split("\n")
      .map(item => item.trim())
      .filter(item => item !== "");

    const settings = {
      title: $("editTitle").value.trim(),
      description: $("editDescription").value.trim(),
      welcomeText: $("editWelcome").value.trim(),
      reminder: $("editReminder").value.trim(),

      gameQuestion: $("editQuestion").value.trim(),
      correctAnswer: $("editCorrectAnswer").value.trim(),
      options: options,

      updatedAt: serverTimestamp()
    };

    if (photoURL) {
      settings.photoURL = photoURL;
    }

    await setDoc(
      doc(db, "site", "settings"),
      settings,
      { merge: true }
    );

    $("ownerMessage").textContent =
      "Pengaturan berhasil disimpan! 🎄";

    $("editPhoto").value = "";

    await loadSettings();

  } catch (error) {
    console.error(error);

    $("ownerMessage").textContent =
      "Gagal menyimpan: " + error.message;
  }
});

// ==========================================
// 9. LOAD SECRET LETTERS
// ==========================================

async function loadLetters() {
  const container = $("letterList");

  container.innerHTML = "";

  try {
    const snapshot = await getDocs(
      collection(db, "letters")
    );

    if (snapshot.empty) {
      container.textContent =
        "Belum ada surat yang dibuat.";

      return;
    }

    snapshot.forEach((item) => {
      const letter = item.data();

      const card = document.createElement("div");
      card.className = "letter-item";

      const title = document.createElement("h4");
      title.textContent = letter.title || "Tanpa judul";

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";

      editButton.addEventListener("click", () => {
        editLetter(item.id, letter);
      });

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Hapus";

      deleteButton.addEventListener("click", () => {
        deleteLetter(item.id);
      });

      card.append(title, editButton, deleteButton);

      container.appendChild(card);
    });

  } catch (error) {
    console.error("Gagal memuat surat:", error);
  }
}

// ==========================================
// 10. ADD / EDIT SECRET LETTER
// ==========================================

$("saveLetterBtn").addEventListener("click", async () => {
  const id = $("editingLetterId").value;

  const password = $("newLetterPassword").value.trim();
  const title = $("newLetterTitle").value.trim();
  const subtitle = $("newLetterSubtitle").value.trim();
  const body = $("newLetterBody").value.trim();

  if (!password || !title || !body) {
    alert("Password, judul, dan isi surat wajib diisi!");
    return;
  }

  try {
    const letterData = {
      password,
      title,
      subtitle,
      body,
      updatedAt: serverTimestamp()
    };

    if (id) {
      await updateDoc(
        doc(db, "letters", id),
        letterData
      );
    } else {
      await addDoc(
        collection(db, "letters"),
        {
          ...letterData,
          createdAt: serverTimestamp()
        }
      );
    }

    clearLetterForm();
    await loadLetters();

    alert("Surat berhasil disimpan! 💌");

  } catch (error) {
    alert("Gagal menyimpan surat: " + error.message);
  }
});

// ==========================================
// 11. EDIT LETTER
// ==========================================

function editLetter(id, letter) {
  $("editingLetterId").value = id;

  $("newLetterPassword").value =
    letter.password || "";

  $("newLetterTitle").value =
    letter.title || "";

  $("newLetterSubtitle").value =
    letter.subtitle || "";

  $("newLetterBody").value =
    letter.body || "";

  $("saveLetterBtn").textContent =
    "💾 Update Surat";

  $("ownerPanel").scrollIntoView({
    behavior: "smooth"
  });
}

// ==========================================
// 12. CLEAR LETTER FORM
// ==========================================

function clearLetterForm() {
  $("editingLetterId").value = "";

  $("newLetterPassword").value = "";
  $("newLetterTitle").value = "";
  $("newLetterSubtitle").value = "";
  $("newLetterBody").value = "";

  $("saveLetterBtn").textContent =
    "＋ Simpan Surat";
}

$("cancelEditBtn").addEventListener("click", () => {
  clearLetterForm();
});

// ==========================================
// 13. DELETE LETTER
// ==========================================

async function deleteLetter(id) {
  const confirmDelete = confirm(
    "Apakah kamu yakin ingin menghapus surat ini?"
  );

  if (!confirmDelete) return;

  try {
    await deleteDoc(doc(db, "letters", id));

    await loadLetters();

    alert("Surat berhasil dihapus!");

  } catch (error) {
    alert("Gagal menghapus surat: " + error.message);
  }
}

// ==========================================
// 14. OPEN SECRET LETTER
// ==========================================

$("openLetterBtn").addEventListener("click", async () => {
  const password = $("letterPassword").value.trim();

  if (!password) {
    alert("Masukkan password surat terlebih dahulu!");
    return;
  }

  try {
    const q = query(
      collection(db, "letters"),
      where("password", "==", password)
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      $("letterResult").classList.remove("hidden");

      $("letterResult").textContent =
        "Password salah atau surat tidak ditemukan.";

      return;
    }

    const letter = snapshot.docs[0].data();

    const result = $("letterResult");

    result.innerHTML = "";

    const title = document.createElement("h3");
    title.textContent = letter.title || "";

    const subtitle = document.createElement("h4");
    subtitle.textContent = letter.subtitle || "";

    const body = document.createElement("p");
    body.textContent = letter.body || "";

    result.append(title, subtitle, body);

    result.classList.remove("hidden");

  } catch (error) {
    console.error(error);
    alert("Gagal membuka surat: " + error.message);
  }
});

// ==========================================
// 15. INITIALIZE WEBSITE
// ==========================================

showVisitor();

loadSettings().catch(error => {
  console.error("Website gagal memuat:", error);
});
