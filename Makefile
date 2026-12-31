export SOURCE_DATE_EPOCH = 1767225600
export FORCE_SOURCE_DATE = 1
.PHONY: check update
# toolchain/ holds only the flake files, so Nix does not copy the paper into its store.
check update:
	nix develop path:$(CURDIR)/toolchain\#manuscript --command python3 build.py $@
