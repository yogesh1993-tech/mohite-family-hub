/*
 * Mohite Family Hub - configuration
 *
 * GOOGLE_CLIENT_ID (optional but needed for Google Drive storage)
 * ---------------------------------------------------------------
 * Paste the "OAuth client ID" you create in Google Cloud Console here, e.g.
 *     123456789-abcdefg.apps.googleusercontent.com
 * A client ID is a PUBLIC identifier (not a password), so it is safe to commit.
 * NEVER paste a "client secret", API key, password or token in this file - the app
 * does not need them.
 *
 * You can also leave this empty and paste the client ID inside the app
 * (Settings -> Google Drive); it is then remembered on that device only.
 * Full steps are in README.md.
 */
window.MOHITE_CONFIG = {
  GOOGLE_CLIENT_ID: ""
};
