# Nginx Setup (one-time, requires sudo)

Run these commands to make games available at `https://work.kakacha.space/yg/`:

```bash
# 1. Add /yg/ location to nginx config
sudo tee -a /etc/nginx/sites-available/origami-battle << 'EOF'
# NOTE: paste this BEFORE the closing } of the https server block
EOF

# Better: open with editor
sudo nano /etc/nginx/sites-available/origami-battle
```

**Add this block inside the `server { listen 443 ... }` block, before the closing `}`:**

```nginx
    location /yg/ {
        alias /home/dev/projects/ya-games/;
        index index.html;
        try_files $uri $uri/ $uri/index.html =404;

        add_header Cross-Origin-Opener-Policy "same-origin" always;
        add_header Cross-Origin-Embedder-Policy "require-corp" always;
    }
```

```bash
# 2. Allow nginx (www-data) to read the directory
chmod o+x /home/dev /home/dev/projects
chmod -R o+rX /home/dev/projects/ya-games

# 3. Test and reload
sudo nginx -t
sudo systemctl reload nginx

# 4. Verify
curl -I https://work.kakacha.space/yg/
```

After this, any subfolder with an `index.html` is automatically available at `/yg/{folder-name}/`.
