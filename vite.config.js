import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { sendContactEmail } from "./server/contactHandler.js";

function contactApiPlugin() {
  return {
    name: "contact-api",
    configureServer(server) {
      console.log(">>> contactApiPlugin configureServer called <<<");
      server.middlewares.use((req, res, next) => {
        if (req.url === "/api/contact" && req.method === "POST") {
          let body = "";
          req.on("data", (chunk) => (body += chunk));
          req.on("end", async () => {
            try {
              const { name, email, subject, message } = JSON.parse(body || "{}");

              if (!name || !email || !subject || !message) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                return res.end(JSON.stringify({ success: false, error: "validation_failed", message: "All fields are required." }));
              }

              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              if (!emailRegex.test(email)) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "application/json");
                return res.end(JSON.stringify({ success: false, error: "validation_failed", message: "Invalid email address." }));
              }

              const result = await sendContactEmail({ name, email, subject, message });

              if (!result.success) {
                const status = result.error === "not_configured" ? 503 : 500;
                res.statusCode = status;
                res.setHeader("Content-Type", "application/json");
                return res.end(JSON.stringify(result));
              }

              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: true, message: "Message sent successfully." }));
            } catch (err) {
              console.error("Contact API error:", err);
              res.statusCode = 500;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ success: false, error: "server_error", message: "Internal server error." }));
            }
          });
        } else {
          next();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contactApiPlugin()],
});