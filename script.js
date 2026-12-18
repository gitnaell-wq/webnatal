
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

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

// =====================================
// 1. FIREBASE CONFIGURATION
// =====================================

const firebaseConfig = {
  apiKey: "AIzaSyAnug8nfG5S5Z4vUoeJA1jSt4P",
  authDomain: "webnatal.firebaseapp.com",
  projectId: "webnatal",
  storageBucket: "webnatal.firebasestorage.app",
  messagingSenderId: "575416284266",
  appId: "1:575416284266:web:e6549a85b5f21050788613",
  measurementId: "G-8Q6J9KKWC3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// GANTI DENGAN UID OWNER DARI FIREBASE AUTH
const OWNER_UID = "MASUKKAN_UID_OWNER";

// =====================================
// 2. HELPER
// =====================================

const $ = (id) => document.getElementById(id);

function showVisitor() {
  $("visitorPage").style.display = "block";
  $("ownerLogin").style.display = "none";
  $("ownerPanel").style.display = "none";
}

function showLogin() {
  $("visitorPage").style.display = "none";
  $("ownerLogin").style.display = "block";
  $("ownerPanel").style.display = "none";
}

function showDashboard() {
  $("visitorPage").style.display = "none";
  $("ownerLogin").style.display = "none";
  $("ownerPanel").style.display = "block";
}

// =====================================
// 3. OWNER LOGIN
// =====================================

$("showOwnerLogin")?.addEventListener("click", () => {
  showLogin();
});

$("backToVisitor")?.addEventListener("click", () => {
  showVisitor();
});

$("ownerLoginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = $("ownerEmail").value.trim();
  const password = $("ownerPassword").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    $("loginError").textContent = "Login gagal: " + error.message;
  }
});

// =====================================
// 4. AUTHENTICATION CHECK
// =====================================

onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === OWNER_UID) {
    showDashboard();
    await loadSettings();
    await loadOwnerData();
  } else {
    if (user) await signOut(auth);
    showVisitor();
  }
});

$("logoutBtn")?.addEventListener("click", async () => {
  await signOut(auth);
  showVisitor();
});

// =====================================
// 5. LOAD WEBSITE SETTINGS
// =====================================

async function loadSettings() {
  try {
    const snapshot = await getDoc(doc(db, "site", "settings"));

    if (!snapshot.exists()) return;

    const data = snapshot.data();

    if ($("siteTitle")) $("siteTitle").textContent = data.title || "";
    if ($("siteMessage")) $("siteMessage").textContent = data.message || "";
    if ($("siteSubtitle")) $("siteSubtitle").textContent = data.subtitle || "";

    if (data.photoURL && $("mainPhoto")) {
      $("mainPhoto").src = data.photoURL;
      $("mainPhoto").style.display = "block";
    }

    if ($("editTitle")) $("editTitle").value = data.title || "";
    if ($("editSubtitle")) $("editSubtitle").value = data.subtitle || "";
    if ($("editMessage")) $("editMessage").value = data.message || "";
    if ($("editReminder")) $("editReminder").value = data.reminder || "";

    if ($("reminderText")) {
      $("reminderText").textContent = data.reminder || "";
    }

  } catch (error) {
    console.error("Gagal memuat pengaturan:", error);
  }
}

// =====================================
// 6. SAVE SETTINGS & UPLOAD PHOTO
// =====================================

$("saveSettingsBtn")?.addEventListener("click", async () => {
  try {
    const file = $("photoUpload")?.files[0];
    let photoURL = "";

    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("File harus berupa gambar.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran gambar maksimal 5 MB.");
        return;
      }

      const imageRef = ref(
        storage,
        "site-images/" + Date.now() + "-" + file.name
      );

      await uploadBytes(imageRef, file);
      photoURL = await getDownloadURL(imageRef);
    }

    const settings = {
      title: $("editTitle").value,
      subtitle: $("editSubtitle").value,
      message: $("editMessage").value,
      reminder: $("editReminder").value,
      updatedAt: serverTimestamp()
    };

    if (photoURL) {
      settings.photoURL = photoURL;
    }

    await setDoc(doc(db, "site", "settings"), settings, {
      merge: true
    });

    alert("Pengaturan berhasil disimpan!");
    await loadSettings();

  } catch (error) {
    alert("Gagal menyimpan: " + error.message);
  }
});

// =====================================
// 7. OWNER DATA
// =====================================

async function loadOwnerData() {
  await loadSettings();
  await loadLetters();
}

// =====================================
// 8. SECRET LETTERS - LOAD
// =====================================

async function loadLetters() {
  const list = $("letterList");
  if (!list) return;

  list.innerHTML = "";

  try {
    const snapshot = await getDocs(collection(db, "letters"));

    snapshot.forEach((document) => {
      const letter = document.data();

      const item = document.createElement("div");
      item.className = "letter-item";

      const title = document.createElement("h3");
      title.textContent = letter.title || "";

      const editButton = document.createElement("button");
      editButton.textContent = "Edit";
      editButton.addEventListener("click", () => {
        editLetter(document.id, letter);
      });

      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Hapus";
      deleteButton.addEventListener("click", () => {
        removeLetter(document.id);
      });

      item.append(title, editButton, deleteButton);
      list.appendChild(item);
    });

  } catch (error) {
    console.error("Gagal memuat surat:", error);
  }
}

// =====================================
// 9. ADD / UPDATE LETTER
// =====================================

let editingLetterId = null;

$("letterForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const letterData = {
    title: $("letterTitle").value.trim(),
    subtitle: $("letterSubtitle").value.trim(),
    password: $("letterPassword").value.trim(),
    body: $("letterBody").value.trim(),
    updatedAt: serverTimestamp()
  };

  try {
    if (editingLetterId) {
      await updateDoc(
        doc(db, "letters", editingLetterId),
        letterData
      );
      editingLetterId = null;
    } else {
      await addDoc(collection(db, "letters"), {
        ...letterData,
        createdAt: serverTimestamp()
      });
    }

    $("letterForm").reset();

    if ($("cancelEditBtn")) {
      $("cancelEditBtn").style.display = "none";
    }

    await loadLetters();
    alert("Surat berhasil disimpan!");

  } catch (error) {
    alert("Gagal menyimpan surat: " + error.message);
  }
});

// =====================================
// 10. EDIT LETTER
// =====================================

function editLetter(id, letter) {
  editingLetterId = id;

  $("letterTitle").value = letter.title || "";
  $("letterSubtitle").value = letter.subtitle || "";
  $("letterPassword").value = letter.password || "";
  $("letterBody").value = letter.body || "";

  if ($("cancelEditBtn")) {
    $("cancelEditBtn").style.display = "inline-block";
  }

  $("letterForm")?.scrollIntoView({
    behavior: "smooth"
  });
}

// =====================================
// 11. CANCEL EDIT
// =====================================

$("cancelEditBtn")?.addEventListener("click", () => {
  editingLetterId = null;
  $("letterForm").reset();
  $("cancelEditBtn").style.display = "none";
});

// =====================================
// 12. DELETE LETTER
// =====================================

async function removeLetter(id) {
  if (!confirm("Yakin ingin menghapus surat ini?")) return;

  try {
    await deleteDoc(doc(db, "letters", id));
    await loadLetters();
    alert("Surat berhasil dihapus!");
  } catch (error) {
    alert("Gagal menghapus surat: " + error.message);
  }
}

// =====================================
// 13. OPEN SECRET LETTER
// =====================================

$("openLetterBtn")?.addEventListener("click", async () => {
  const password = $("secretPassword").value.trim();

  if (!password) {
    alert("Masukkan password surat terlebih dahulu.");
    return;
  }

  try {
    const q = query(
      collection(db, "letters"),
      where("password", "==", password)
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      alert("Password surat tidak ditemukan!");
      return;
    }

    const letter = snapshot.docs[0].data();

    $("openedLetterTitle").textContent = letter.title || "";
    $("openedLetterSubtitle").textContent = letter.subtitle || "";
    $("openedLetterBody").textContent = letter.body || "";

    $("openedLetter").style.display = "block";

  } catch (error) {
    alert("Gagal membuka surat: " + error.message);
  }
});

// =====================================
// 14. CLOSE SECRET LETTER
// =====================================

$("closeLetterBtn")?.addEventListener("click", () => {
  $("openedLetter").style.display = "none";
});

// =====================================
// 15. MINI GAME
// =====================================

// Contoh mini-game sederhana: klik tombol
let gameScore = 0;

$("gameButton")?.addEventListener("click", () => {
  gameScore++;

  if ($("gameScore")) {
    $("gameScore").textContent = gameScore;
  }
});

$("resetGameBtn")?.addEventListener("click", () => {
  gameScore = 0;

  if ($("gameScore")) {
    $("gameScore").textContent = "0";
  }
});

// =====================================
// 16. INITIAL PAGE
// =====================================

showVisitor();
