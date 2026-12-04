"use client";
import AccountForm from "./AccountForm";
import SettingsBar from "./SettingsBar";

/** Sign-in and season age limit. Always available to organizers, locked or not. */
export default function AccountSection({ email, maxAge, maxAgeConfirmed }: { email: string; maxAge: number; maxAgeConfirmed: boolean }) {
  return (
    <>
      <section className="panel"><h3>Signed in as</h3><p>{email}</p></section>
      <section className="panel"><h3>Season age limit</h3><SettingsBar maxAge={maxAge} confirmed={maxAgeConfirmed} /></section>
      <div className="cols" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <AccountForm />
        <div className="panel">
          <h3 style={{ marginBottom: 8 }}>Other ways in</h3>
          <ul className="list" style={{ paddingLeft: 18 }}>
            <li>Password (set it here).</li>
            <li>Email link, opened in the same browser.</li>
            <li>Email code, which works on any device.</li>
            <li>Forgot password on the sign-in page sends a reset link.</li>
          </ul>
          <form action="/auth/signout" method="post" style={{ marginTop: 16 }}><button className="btn ghost" type="submit">Sign out</button></form>
        </div>
      </div>
    </>
  );
}
