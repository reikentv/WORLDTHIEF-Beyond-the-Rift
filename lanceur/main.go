package main

import (
	_ "embed"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

//go:embed index.html
var gameHTML []byte

func msg(text string) {
	u := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(text)
	c, _ := syscall.UTF16PtrFromString("WORLDTHIEF")
	u.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x30)
}

func findBrowser() string {
	var cands []string
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		b := os.Getenv(env)
		if b == "" {
			continue
		}
		cands = append(cands,
			filepath.Join(b, "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(b, "Google", "Chrome", "Application", "chrome.exe"))
	}
	for _, c := range cands {
		if st, err := os.Stat(c); err == nil && !st.IsDir() {
			return c
		}
	}
	return ""
}

func main() {
	if checkUpdate() {
		return
	}
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = os.TempDir()
	}
	dir := filepath.Join(base, "WORLDTHIEF")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		msg("Impossible de créer le dossier du jeu :\n" + err.Error())
		return
	}
	page := filepath.Join(dir, "index.html")
	if err := os.WriteFile(page, gameHTML, 0o644); err != nil {
		msg("Impossible d'écrire les fichiers du jeu :\n" + err.Error())
		return
	}
	u := url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(page)}
	br := findBrowser()
	if br != "" {
		cmd := exec.Command(br,
			"--app="+u.String(),
			"--user-data-dir="+filepath.Join(dir, "profil"),
			"--window-size=1400,860",
			"--no-first-run", "--no-default-browser-check", "--disable-features=Translate")
		if err := cmd.Start(); err == nil {
			return
		}
	}
	// secours : navigateur par défaut
	if err := exec.Command("rundll32", "url.dll,FileProtocolHandler", page).Start(); err != nil {
		msg("Aucun navigateur trouvé (Edge ou Chrome).\nOuvre ce fichier à la main :\n" + page)
	}
}
