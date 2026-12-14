#pragma once

/**
 * Product name the native installer helper draws.
 *
 * The NSIS build writes `installer-product.h` from the selected brand manifest
 * next to the compiled helper, so one source tree serves every brand. A compile
 * that carries no generated header (a bare checkout, a unit build) keeps the
 * shipped brand rather than failing.
 */
#if __has_include("installer-product.h")
#include "installer-product.h"
#else
// The shipped display name, spelled with universal character names so a bare
// checkout compiles whatever its source encoding is. A packaged build always
// includes the generated header above, which carries the selected brand.
#define DSH_INSTALLER_PRODUCT_NAME L"AI\u5B66\u4F34"
#endif
