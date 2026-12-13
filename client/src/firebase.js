import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup,
  setPersistence,
  browserLocalPersistence,
} from "firebase/auth";

/**
 * Firebase Configuration
 * Get these from: https://firebase.google.com/docs/web/setup
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env
    .VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env
    .VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env
    .VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env
    .VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env
    .VITE_FIREBASE_APP_ID,
};

/**
 * Validate Firebase configuration
 * Ensures all required environment variables are set
 */
const validateConfig = (config) => {
  const requiredFields = [
    "apiKey",
    "authDomain",
    "projectId",
    "storageBucket",
    "messagingSenderId",
    "appId",
  ];

  const missingFields = requiredFields.filter(
    (field) => !config[field]
  );

  return missingFields.length === 0;
};

/**
 * Initialize Firebase
 */
let app;
let auth;
let googleProvider;
let githubProvider;

try {
  if (validateConfig(firebaseConfig)) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);

    // Enable persistence - keeps user logged in after refresh
    setPersistence(auth, browserLocalPersistence).catch(
      (error) => {
        console.warn(
          "Firebase persistence error:",
          error.message
        );
      }
    );

    // Initialize providers
    googleProvider = new GoogleAuthProvider();
    githubProvider = new GithubAuthProvider();

    // Configure Google provider
    googleProvider.addScope("profile");
    googleProvider.addScope("email");

    // Configure GitHub provider
    githubProvider.addScope("user:email");

    console.log("Firebase initialized successfully");
  } else {
    console.warn("Firebase configuration not found or incomplete. Falling back to mock authentication in development.");
  }
} catch (error) {
  console.error("Firebase initialization error:", error);
}

/**
 * Export Firebase services
 */
export { app, auth, googleProvider, githubProvider };

/**
 * Check if Firebase is initialized
 */
export const isFirebaseInitialized = () => {
  return (
    app !== undefined &&
    auth !== undefined &&
    googleProvider !== undefined &&
    githubProvider !== undefined
  );
};

/**
 * Sign in via Firebase OAuth popup ("google" or "github") and return normalized profile data.
 */
export const signInWithOAuthProvider = async (providerName) => {
  if (!isFirebaseInitialized()) {
    throw new Error("Firebase OAuth is not configured.");
  }

  const provider = providerName === "github" ? githubProvider : googleProvider;
  const result = await signInWithPopup(auth, provider);
  const email = result.user.email || result.user.providerData?.[0]?.email;

  if (!email) {
    throw new Error(
      `No email was returned from ${providerName === "github" ? "GitHub" : "Google"}. Check your account email visibility settings.`
    );
  }

  return {
    email,
    fullName:
      result.user.displayName ||
      result.user.reloadUserInfo?.screenName ||
      email.split("@")[0] ||
      "User",
    profilePic: result.user.photoURL || "",
  };
};

export default app;
