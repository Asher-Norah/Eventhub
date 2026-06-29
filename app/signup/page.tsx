"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/app/components/auth-shell";

type Role = "ATTENDEE" | "ORGANIZER";

export default function SignupPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("ATTENDEE");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Signup failed");
        return;
      }

      alert("Account created successfully. You can now log in.");
      router.push("/login");
    } finally {
      setIsSubmitting(false);
    }
  };

  const socialLinks = {
    google: "/auth/google",
    facebook: "/auth/facebook",
    linkedin: "/auth/linkedin",
  };

  const renderSocialIcon = (provider: "google" | "facebook" | "linkedin") => {
    if (provider === "google") {
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.2-1.8 2.9l2.9 2.2c1.7-1.6 2.7-3.9 2.7-6.7 0-.6-.1-1.2-.2-1.8H12Z" />
          <path fill="#34A853" d="M12 22c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.8-3.1.8-2.4 0-4.4-1.6-5.1-3.8H3.9v2.4C5.4 20.1 8.5 22 12 22Z" />
          <path fill="#4A90E2" d="M6.9 13.8c-.2-.5-.3-1.1-.3-1.7s.1-1.2.3-1.7V7.9H3.9c-.7 1.4-1.1 3-1.1 4.7s.4 3.3 1.1 4.7l3-2.3Z" />
          <path fill="#FBBC05" d="M12 6.1c1.3 0 2.5.4 3.4 1.2l2.6-2.6A9.9 9.9 0 0 0 12 2 9.98 9.98 0 0 0 3.9 7.9l3 2.3C7.6 7.7 9.6 6.1 12 6.1Z" />
        </svg>
      );
    }

    if (provider === "facebook") {
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#fff" d="M13.5 21v-8h2.7l.4-3.1h-3.1V3.9c0-.9.3-1.5 1.6-1.5H17V.1c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H8.3V13h2.5v8h2.7Z" />
        </svg>
      );
    }

    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#fff" d="M6.9 7.3c.8-.7 1.9-1.1 3.2-1.1 1.8 0 3.2.8 4 2.3l-1.8 1.2c-.5-.8-1.2-1.2-2.2-1.2-1.1 0-2 .5-2.6 1.4L6.9 7.3Zm6 9.7c-1 0-1.8-.3-2.4-.9l-1.7 1.3c1 .8 2.2 1.3 3.7 1.3 2.2 0 3.8-.8 4.8-2.4l-1.8-1.2c-.6 1-1.7 1.6-3 1.6Zm-8.6-3.9h4.2v-1.6H4.3v1.6Zm13.7-3.2c.5.4.9 1 .9 1.8 0 .7-.3 1.3-.8 1.8l-1.7-1.2c.2-.3.3-.5.3-.7s-.1-.5-.3-.7l1.6-1.1Z" />
      </svg>
    );
  };

  return (
    <AuthShell
      title="Create account"
      subtitle="Sign up to start managing events."
      footerText="Already have an account?"
      footerLinkText="Log in"
      footerHref="/login"
    >
      <form onSubmit={handleSubmit} style={styles.form}>
        <label htmlFor="name" style={styles.label}>
          Full Name
        </label>
        <input
          id="name"
          type="text"
          placeholder="Your name"
          style={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <label htmlFor="email" style={styles.label}>
          Email
        </label>
        <input
          id="email"
          type="email"
          placeholder="you@example.com"
          style={styles.input}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password" style={styles.label}>
          Password
        </label>
        <input
          id="password"
          type={showPassword ? "text" : "password"}
          placeholder="Create a password"
          style={styles.input}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <label style={styles.showPasswordLabel}>
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            style={styles.showPasswordCheckbox}
          />
          Show password
        </label>

        <fieldset style={styles.fieldset}>
          <legend style={styles.label}>I want to</legend>
          <div style={styles.roleGrid}>
            <label style={{ ...styles.roleCard, ...(role === "ATTENDEE" ? styles.roleCardActive : {}) }}>
              <input
                type="radio"
                name="role"
                value="ATTENDEE"
                checked={role === "ATTENDEE"}
                onChange={() => setRole("ATTENDEE")}
                style={styles.radioHidden}
              />
              <span style={styles.roleIcon}>🎟️</span>
              <span style={styles.roleTitle}>Attend Events</span>
              <span style={styles.roleDesc}>Browse and join events</span>
            </label>

            <label style={{ ...styles.roleCard, ...(role === "ORGANIZER" ? styles.roleCardActive : {}) }}>
              <input
                type="radio"
                name="role"
                value="ORGANIZER"
                checked={role === "ORGANIZER"}
                onChange={() => setRole("ORGANIZER")}
                style={styles.radioHidden}
              />
              <span style={styles.roleIcon}>🗓️</span>
              <span style={styles.roleTitle}>Organize Events</span>
              <span style={styles.roleDesc}>Create and manage events</span>
            </label>
          </div>
        </fieldset>

        <button type="submit" style={styles.primaryBtn} disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Sign up"}
        </button>
      </form>

      <div style={styles.divider}>or continue with</div>

      <div style={styles.socialGrid}>
        <a href={socialLinks.google} style={{ ...styles.socialBtn, ...styles.google }} aria-label="Sign up with Google">
          {renderSocialIcon("google")}
        </a>
        <a href={socialLinks.facebook} style={{ ...styles.socialBtn, ...styles.facebook }} aria-label="Sign up with Facebook">
          {renderSocialIcon("facebook")}
        </a>
        <a href={socialLinks.linkedin} style={{ ...styles.socialBtn, ...styles.linkedin }} aria-label="Sign up with LinkedIn">
          {renderSocialIcon("linkedin")}
        </a>
      </div>
    </AuthShell>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    textAlign: "left",
  },
  label: {
    fontSize: "14px",
    fontWeight: "700",
    color: "#0f172a",
  },
  showPasswordLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    color: "#475569",
    marginTop: "4px",
  },
  showPasswordCheckbox: {
    width: "16px",
    height: "16px",
  },
  input: {
    padding: "13px 14px",
    borderRadius: "12px",
    border: "1px solid #d8dde6",
    fontSize: "15px",
    outline: "none",
    background: "#fff",
  },
  fieldset: {
    border: "none",
    padding: 0,
    margin: "4px 0 0",
  },
  roleGrid: {
    display: "flex",
    gap: "10px",
    marginTop: "8px",
  },
  roleCard: {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "4px",
  padding: "14px 10px",
  borderRadius: "12px",
  borderWidth: "2px",        // ← split shorthand
  borderStyle: "solid",      // ← split shorthand
  borderColor: "#e2e8f0",    // ← split shorthand
  background: "#f8fafc",
  cursor: "pointer",
  transition: "border-color 0.15s, background 0.15s",
  textAlign: "center" as const,
},
roleCardActive: {
  borderColor: "#2563eb",    // ← now safe to override
  background: "#eff6ff",
},
  radioHidden: {
    position: "absolute" as const,
    opacity: 0,
    width: 0,
    height: 0,
  },
  roleIcon: {
    fontSize: "22px",
    lineHeight: 1,
  },
  roleTitle: {
    fontSize: "13px",
    fontWeight: "700",
    color: "#0f172a",
  },
  roleDesc: {
    fontSize: "11px",
    color: "#64748b",
  },
  primaryBtn: {
    marginTop: "8px",
    padding: "13px 16px",
    border: "none",
    borderRadius: "12px",
    background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
    color: "#fff",
    fontSize: "15px",
    fontWeight: "700",
    cursor: "pointer",
  },
  divider: {
    margin: "22px 0 14px",
    color: "#64748b",
    fontSize: "14px",
    textAlign: "center",
  },
  socialGrid: {
    display: "flex",
    justifyContent: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  socialBtn: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "46px",
    height: "46px",
    padding: 0,
    borderRadius: "999px",
    textDecoration: "none",
    boxShadow: "0 8px 18px rgba(15, 23, 42, 0.12)",
  },
  google: {
    background: "#fff",
    border: "1px solid #dadce0",
    color: "#111",
  },
  facebook: {
    background: "#1877F2",
    color: "#fff",
  },
  linkedin: {
    background: "#0A66C2",
    color: "#fff",
  },
};