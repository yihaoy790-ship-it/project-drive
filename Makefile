# Run from the repository root. No dependency install is required for test.
PYTHON ?= python3
PROJECT := HouChang_M0
PORT ?= 8765

.PHONY: test verify serve browser package
test:
	cd $(PROJECT) && node tests/check.cjs
	$(PYTHON) -B $(PROJECT)/HC_K1/check.py
	$(PYTHON) -B scripts/check_pages.py

verify:
	$(PYTHON) -B $(PROJECT)/tools/verify.py

serve:
	$(PYTHON) -B $(PROJECT)/tools/serve.py $(PORT)

browser:
	$(PYTHON) -B $(PROJECT)/tests/offline.py
	$(PYTHON) -B $(PROJECT)/tests/tools.py
	$(PYTHON) -B $(PROJECT)/tests/browser.py

package: test
	$(PYTHON) -B scripts/package.py
