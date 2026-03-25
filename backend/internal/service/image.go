package service

import (
	"encoding/base64"
	"fmt"
	"strings"
)

func decodeDataURLImage(dataURL string) ([]byte, string, error) {
	parts := strings.SplitN(dataURL, ",", 2)
	if len(parts) != 2 {
		return nil, "", fmt.Errorf("invalid data url")
	}

	meta := parts[0]
	data := parts[1]

	ext := "png"
	if strings.Contains(meta, "image/jpeg") {
		ext = "jpg"
	} else if strings.Contains(meta, "image/png") {
		ext = "png"
	}

	decoded, err := base64.StdEncoding.DecodeString(data)
	if err != nil {
		return nil, "", fmt.Errorf("base64 decode: %w", err)
	}
	return decoded, ext, nil
}

