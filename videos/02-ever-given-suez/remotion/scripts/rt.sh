export TEMP=$PWD/rtmp TMP=$PWD/rtmp TMPDIR=$PWD/rtmp
npx remotion render src/index.ts SuezShort "$@" --browser-executable=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome --gl=swangle --timeout=400000 --log=error
