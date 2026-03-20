#!/bin/bash
BASE="http://localhost:3002"
SLUG="test-minio-$(date +%s)"
TMPFILE="$USERPROFILE/AppData/Local/Temp/minio-test.txt"
DLFILE="$USERPROFILE/AppData/Local/Temp/minio-downloaded.txt"

echo "========================================="
echo "  FULL FLOW: FileManager + MinIO"
echo "========================================="

# 1. LOGIN
echo ""
echo "▶ [1/5] Login..."
LOGIN=$(curl -s -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@admin.com","password":"admin1234"}')
echo "  $LOGIN"
TOKEN=$(echo "$LOGIN" | sed 's/.*"token":"\([^"]*\)".*/\1/')
if [ "$TOKEN" = "$LOGIN" ] || [ -z "$TOKEN" ]; then
  echo "❌ Login failed"; exit 1
fi
echo "✅ Token: ${TOKEN:0:40}..."

# 2. TẠO PROJECT
echo ""
echo "▶ [2/5] Tạo project slug=$SLUG..."
PROJECT=$(curl -s -X POST "$BASE/api/projects" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"name\":\"Test MinIO\",\"slug\":\"$SLUG\",\"description\":\"MinIO e2e test\"}")
echo "  $PROJECT"
PROJECT_ID=$(echo "$PROJECT" | sed 's/.*"id":"\([^"]*\)".*/\1/')
if [ "$PROJECT_ID" = "$PROJECT" ] || [ -z "$PROJECT_ID" ]; then
  echo "❌ Create project failed"; exit 1
fi
echo "✅ Project ID: $PROJECT_ID"

# 3. UPLOAD FILE
echo ""
echo "▶ [3/5] Upload file lên MinIO..."
echo "Hello from MinIO e2e test! Time: $(date)" > "$TMPFILE"
UPLOAD=$(curl -s -X POST "$BASE/api/files/upload?projectId=$PROJECT_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -F "files=@$TMPFILE")
echo "  $UPLOAD"
if echo "$UPLOAD" | grep -q '"error"'; then
  echo "❌ Upload failed"; exit 1
fi
FILE_ID=$(echo "$UPLOAD" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
echo "✅ Upload OK — File ID: $FILE_ID"

# 4. LIST FILES
echo ""
echo "▶ [4/5] List files..."
LIST=$(curl -s "$BASE/api/files?projectId=$PROJECT_ID" \
  -H "Authorization: Bearer $TOKEN")
echo "  $LIST"
if echo "$LIST" | grep -q '"error"'; then
  echo "❌ List failed"; exit 1
fi
echo "✅ List OK"

# 5. DOWNLOAD
echo ""
echo "▶ [5/5] Download file..."
if [ -n "$FILE_ID" ]; then
  HTTP=$(curl -s -o "$DLFILE" -w "%{http_code}" \
    "$BASE/api/files/$FILE_ID/download?projectId=$PROJECT_ID" \
    -H "Authorization: Bearer $TOKEN")
  echo "  HTTP: $HTTP"
  if [ "$HTTP" = "200" ]; then
    echo "  Content: $(cat "$DLFILE")"
    echo "✅ Download OK"
  else
    echo "  Response: $(cat "$DLFILE")"
    echo "  Thử signed URL..."
    SIGNED=$(curl -s "$BASE/api/files/$FILE_ID/signed-url?projectId=$PROJECT_ID" \
      -H "Authorization: Bearer $TOKEN")
    echo "  $SIGNED"
  fi
else
  echo "  ⚠ No FILE_ID"
fi

echo ""
echo "========================================="
echo "  ✅ ALL DONE!"
echo "========================================="
