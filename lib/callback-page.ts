type Profile = {
    username: string;
    name: string;
    avatarUrl?: string;
    profileUrl?: string;
  };
  
  export type CallbackResult =
    | { user: Profile }
    | { error: string; debug?: Record<string, boolean> };
  
  // Escape ข้อมูลก่อนนำไปใส่ใน HTML
  function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[character]!);
  }
  
  function avatarUrl(value: unknown) {
    try {
      const url = new URL(typeof value === "string" ? value : "");
      return url.protocol === "https:" && url.hostname === "avatars.githubusercontent.com"
        && !url.port && !url.username && !url.password ? escapeHtml(url.href) : "";
    } catch {
      return "";
    }
  }
  
  export function renderCallbackPage(result: CallbackResult) {
    let content: string;
  
    if ("user" in result) {
      const user = result.user;
      const name = typeof user.name === "string" ? user.name : user.username;
      const avatar = avatarUrl(user.avatarUrl);
      const initials = name.trim().split(/\s+/).slice(0, 2)
        .map((word) => Array.from(word)[0] ?? "").join("").toUpperCase();
  
      let picture = `<span aria-label="Profile initials">${escapeHtml(initials || "GH")}</span>`;
      if (avatar) {
        picture = `<img src="${avatar}" alt="${escapeHtml(name)}'s GitHub avatar" width="96" height="96" referrerpolicy="no-referrer">`;
      }
  
      content = `
        <div class="avatar">${picture}</div>
        <h1>${escapeHtml(name)}</h1>
      `;
    } else {
      content = `
        <h1>Sign-in failed</h1>
        <p>${escapeHtml(result.error)}</p>
        <a href="/api/auth/login/github">Try again</a>
      `;
    }
  
    return `<!doctype html>
  <html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="referrer" content="no-referrer">
    <meta name="color-scheme" content="light">
    <title>GitHub profile · MP-6</title>
    <link rel="stylesheet" href="/callback.css">
  </head>
  <body>
    <main class="profile-card">
      ${content}
    </main>
  </body>
  </html>`;
  }