export SOURCE_DATE_EPOCH = 1767225600
export FORCE_SOURCE_DATE = 1
.PHONY: check update
check update:
	nix develop path:$(CURDIR)\#manuscript --command python3 build.py $@
