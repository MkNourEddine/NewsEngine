export function friendlyAuthMessage(code?: string, fallback = "Something went wrong. Please try again.") {
    switch (code) {
        // Sign-in
        case "auth/wrong-password":
        case "auth/invalid-credential":
            return "The email or password is incorrect.";
        case "auth/user-not-found":
            return "We couldn’t find an account with that email.";
        case "auth/too-many-requests":
            return "Too many tries. Please wait a moment and try again.";

        // Sign-up
        case "auth/email-already-in-use":
            return "That email is already being used. Try signing in instead.";
        case "auth/weak-password":
            return "Please choose a stronger password (at least 6 characters).";

        // Google / popups
        case "auth/popup-blocked":
            return "Your browser blocked a popup. Allow popups and try again.";
        case "auth/credential-already-in-use":
            return "This Google account is already linked to another account. You can continue without linking.";

        default:
            return fallback;
    }
}

export function validateEmailPassword(email: string, password: string, forSignup = false) {
    const errors: Record<string, string> = {};
    if (!email.trim()) errors.email = "Please enter your email.";
    if (!password) {
        errors.password = "Please enter your password.";
    } else if (forSignup && password.length < 6) {
        errors.password = "Use at least 6 characters.";
    }
    return errors;
}
