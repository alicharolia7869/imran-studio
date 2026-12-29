# Troubleshooting — Imran Studio

## Common Issues & Solutions

### 1. Cannot Log In

**Symptoms:** Login form shows "Invalid email or password" or redirects back to login.

**Solutions:**
- Verify your email and password are correct.
- Check that `AUTH_JWT_SECRET` is set in your environment variables. Without it, session cookies cannot be signed/verified.
- Clear your browser cookies and try again.
- If you forgot your password, use the **Forgot Password** link to reset it.

### 2. Tracking Link Doesn't Work

**Symptoms:** Customer clicks tracking link and sees "Invalid tracking reference" or "Expired".

**Solutions:**
- The link may have expired (tracking links expire after 30 days).
- The link may have been revoked by the studio.
- Ask the studio to generate a new tracking link for your order.
- Verify you're using the correct link (not a different customer's link).

### 3. Order Status Not Updating

**Symptoms:** Changes made in the admin dashboard are not reflected in the customer tracking page.

**Solutions:**
- Refresh the customer tracking page to see the latest status.
- Verify the order status was saved in the admin dashboard.
- Check that the tracking token is still active (not revoked or expired).

### 4. Build Fails

**Symptoms:** `npm run build` exits with errors.

**Solutions:**
- Run `npm install` to ensure all dependencies are installed.
- Check that Node.js version is 18 or higher.
- Review the error output for TypeScript or ESLint issues.
- Delete `.next` directory and rebuild: `rm -rf .next && npm run build`

### 5. WhatsApp Messages Not Sending

**Symptoms:** WhatsApp integration shows "WhatsApp notifications are disabled" or messages fail.

**Solutions:**
- Verify WhatsApp is enabled in Settings.
- Check that the customer has opted in to WhatsApp notifications.
- Verify WhatsApp API credentials are configured.
- Check that the customer's phone number is valid.
- WhatsApp messages are not sent during testing to avoid contacting real customers.

### 6. Database Locked or Corrupted

**Symptoms:** Application crashes with SQLite errors or data appears missing.

**Solutions:**
- Restore from a backup (see `DATABASE_BACKUP_GUIDE.md`).
- Ensure only one instance of the application is writing to the database at a time.
- Check disk space and file permissions on `prisma/dev.db`.

### 7. Session Expires Too Quickly

**Symptoms:** Users are logged out frequently.

**Solutions:**
- Session cookies are secure and HTTP-only. They expire based on the JWT token expiry.
- Check that the system clock is correct on the server.
- For development, `NODE_ENV` is not `production`, so cookies may not have the `secure` flag.

### 8. Payment Balance Incorrect

**Symptoms:** Outstanding balance doesn't match expected amount.

**Solutions:**
- Verify all payments for the order are recorded.
- Check that refunded payments are excluded (they are not counted toward the balance).
- The balance is calculated as: `Order Total - Total Paid (excluding refunds)`.
- Cancelled orders have outstanding balance forced to 0.

### 9. Cannot Access Admin Routes

**Symptoms:** Redirect to login when accessing `/dashboard`, `/orders`, etc.

**Solutions:**
- You are not authenticated. Log in first.
- Your session may have expired. Log in again.
- Your account may not have the required permissions. Contact the admin.

### 10. Application Won't Start

**Symptoms:** `npm start` fails or crashes.

**Solutions:**
- Ensure the build was successful: `npm run build`.
- Check that port 3000 is available.
- Verify `AUTH_JWT_SECRET` is set.
- Check the console output for specific error messages.

## Getting Help

If you cannot resolve an issue:
1. Check the browser console for error messages.
2. Check the server logs for stack traces.
3. Verify your environment variables are set correctly.
4. Contact the system administrator or developer.
