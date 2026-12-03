package main

import (
	"encoding/json"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

// Version du jeu embarquée dans le lanceur (comparée au dernier « release » GitHub).
const Version = "1.12.3"

// Variant : "triche" pour la version avec le mode Admin (fixé à la compilation)
var Variant = ""
const repoAPI = "https://api.github.com/repos/reikentv/WORLDTHIEF-Beyond-the-Rift/releases/latest"
// Secours sans « release » : un fichier version.json à la racine du dépôt.
const versionJSON = "https://raw.githubusercontent.com/reikentv/WORLDTHIEF-Beyond-the-Rift/main/version.json"

func ask(text string) bool {
	u := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(text)
	c, _ := syscall.UTF16PtrFromString("WORLDTHIEF — mise à jour")
	r, _, _ := u.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x4|0x20) // Oui/Non + icône question
	return r == 6
}

func parseVer(s string) []int {
	s = strings.TrimPrefix(strings.TrimPrefix(strings.TrimSpace(s), "v"), "V")
	var out []int
	for _, p := range strings.Split(s, ".") {
		n, err := strconv.Atoi(strings.TrimFunc(p, func(r rune) bool { return r < '0' || r > '9' }))
		if err != nil {
			break
		}
		out = append(out, n)
	}
	return out
}

func newer(a, b string) bool { // a > b ?
	x, y := parseVer(a), parseVer(b)
	for i := 0; i < len(x) || i < len(y); i++ {
		var p, q int
		if i < len(x) {
			p = x[i]
		}
		if i < len(y) {
			q = y[i]
		}
		if p != q {
			return p > q
		}
	}
	return false
}

// checkUpdate : renvoie true si le lanceur a été remplacé et relancé (il faut alors quitter).
func checkUpdate() bool {
	self, err := os.Executable()
	if err != nil {
		return false
	}
	os.Remove(self + ".old") // reste d'une mise à jour précédente
	cl := &http.Client{Timeout: 5 * time.Second}
	req, _ := http.NewRequest("GET", repoAPI, nil)
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "WORLDTHIEF-launcher")
	var rel struct {
		Tag    string `json:"tag_name"`
		Assets []struct {
			Name string `json:"name"`
			URL  string `json:"browser_download_url"`
		} `json:"assets"`
	}
	url := ""
	if resp, err := cl.Do(req); err == nil {
		if resp.StatusCode == 200 && json.NewDecoder(resp.Body).Decode(&rel) == nil {
			for _, a := range rel.Assets {
				n := strings.ToLower(a.Name)
				if strings.HasSuffix(n, ".exe") && strings.Contains(n, "triche") == (Variant == "triche") {
					url = a.URL
					break
				}
			}
		}
		resp.Body.Close()
	}
	if url == "" { // pas de release : version.json
		var vj struct {
			Version string `json:"version"`
			URL     string `json:"url"`
			URLT    string `json:"url_triche"`
		}
		r, err := cl.Get(versionJSON)
		if err != nil {
			return false
		}
		ok := r.StatusCode == 200 && json.NewDecoder(r.Body).Decode(&vj) == nil
		r.Body.Close()
		if !ok {
			return false
		}
		rel.Tag, url = vj.Version, vj.URL
		if Variant == "triche" {
			url = vj.URLT
		}
	}
	if !newer(rel.Tag, Version) {
		return false
	}
	if url == "" || !ask("Une nouvelle version de WORLDTHIEF est disponible ("+rel.Tag+").\nVous avez la version "+Version+".\n\nLa télécharger et l'installer maintenant ?") {
		return false
	}
	dl := &http.Client{Timeout: 5 * time.Minute}
	r2, err := dl.Get(url)
	if err != nil || r2.StatusCode != 200 {
		msg("Le téléchargement a échoué. Le jeu démarre dans sa version actuelle.")
		return false
	}
	defer r2.Body.Close()
	tmp := filepath.Join(filepath.Dir(self), "WORLDTHIEF_nouveau.exe.tmp")
	f, err := os.Create(tmp)
	if err != nil {
		msg("Impossible d'écrire la mise à jour : " + err.Error())
		return false
	}
	_, err = io.Copy(f, r2.Body)
	f.Close()
	if err != nil {
		os.Remove(tmp)
		return false
	}
	// Windows ne permet pas d'écraser un .exe en cours d'exécution, mais permet de le renommer.
	if os.Rename(self, self+".old") != nil {
		os.Remove(tmp)
		return false
	}
	if os.Rename(tmp, self) != nil {
		os.Rename(self+".old", self)
		return false
	}
	exec.Command(self).Start()
	return true
}
