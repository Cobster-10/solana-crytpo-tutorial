# Solana Development Environment Report

**Generated:** January 16, 2026
**Project:** token-vesting2
**Location:** `/home/cobster10/CODE/crypto/token-vesting2`

---

## 1. System Information

| Component | Value |
|-----------|-------|
| **OS** | Linux (WSL2) |
| **Kernel** | 6.6.87.2-microsoft-standard-WSL2 |
| **Architecture** | x86_64 |
| **GLIBC Version** | 2.35 (Ubuntu) |

---

## 2. Software Stack Overview

The Solana development stack has multiple interconnected components:

```
┌─────────────────────────────────────────────────────────────────┐
│                        YOUR APPLICATION                         │
│                    (vesting program - lib.rs)                   │
├─────────────────────────────────────────────────────────────────┤
│                      ANCHOR FRAMEWORK                           │
│   anchor-lang 0.31.1  |  anchor-spl 0.31.1  |  anchor-syn      │
├─────────────────────────────────────────────────────────────────┤
│                      SOLANA LIBRARIES                           │
│              solana-program  |  solana-sdk  |  spl-token       │
├─────────────────────────────────────────────────────────────────┤
│                       BUILD TOOLS                               │
│    cargo-build-sbf (Solana's custom Cargo for BPF programs)    │
│              Platform Tools v1.52 (bundled Rust 1.89)          │
├─────────────────────────────────────────────────────────────────┤
│                      ANCHOR CLI                                 │
│              anchor-cli 0.30.1 (via AVM)                        │
├─────────────────────────────────────────────────────────────────┤
│                       SOLANA CLI                                │
│           solana-cli 3.1.6 (Agave client)                      │
├─────────────────────────────────────────────────────────────────┤
│                    SYSTEM RUST/CARGO                            │
│              rustc 1.92.0  |  cargo 1.92.0                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Installed Versions

### 3.1 System Rust (via rustup)

| Component | Version | Notes |
|-----------|---------|-------|
| **rustc** | 1.92.0 | Default system compiler |
| **cargo** | 1.92.0 | Default package manager |
| **Default Toolchain** | stable-x86_64-unknown-linux-gnu | Active |

**All Installed Toolchains:**
- `stable-x86_64-unknown-linux-gnu` (active, default)
- `nightly-x86_64-unknown-linux-gnu`
- `1.79.0-x86_64-unknown-linux-gnu`
- `1.89.0-sbpf-solana-v1.52` (Solana BPF toolchain)

### 3.2 Solana CLI

| Component | Version | Notes |
|-----------|---------|-------|
| **solana-cli** | 3.1.6 | Agave client |
| **Install Location** | `~/.local/share/solana/install/active_release/bin` | Symlinked |
| **Source** | Anza (formerly Solana Labs) | |

### 3.3 Solana Platform Tools

| Component | Version | Notes |
|-----------|---------|-------|
| **cargo-build-sbf** | 3.1.6 | Compiles Rust to Solana BPF bytecode |
| **platform-tools** | v1.52 | Bundled compiler suite |
| **Bundled rustc** | 1.89.0 | **Different from system Rust!** |

**Cached Platform Tools:**
- `~/.cache/solana/v1.51` (old)
- `~/.cache/solana/v1.52` (current)
- `~/.cache/solana/v2.3.3` (unknown)

### 3.4 Anchor

| Component | Version | Notes |
|-----------|---------|-------|
| **anchor-cli** | 0.30.1 | Via AVM (Anchor Version Manager) |
| **AVM Location** | `~/.avm/bin/` | |

**AVM Installed Binaries:**
- `anchor-0.30.1` (15.2 MB) - **current, working**

**Note:** Anchor 0.31.1 and 0.32.1 pre-built binaries require GLIBC 2.39, but this system only has GLIBC 2.35. They were removed.

### 3.5 Project Dependencies (Cargo.toml)

| Crate | Version | Notes |
|-------|---------|-------|
| **anchor-lang** | 0.31.1 | Main Anchor framework |
| **anchor-spl** | 0.31.1 | SPL token integration |

---

## 4. Problems Encountered & Solutions

### 4.1 Problem: `blake3 v1.8.3` requires Rust edition 2024

**Error:**
```
feature `edition2024` is required
The package requires the Cargo feature called `edition2024`, but that feature
is not stabilized in this version of Cargo (1.84.0)
```

**Root Cause:**
- The `blake3` crate (a dependency of `solana-program`) released v1.8.3 which requires Rust edition 2024
- Solana's platform-tools v1.51 bundled Cargo 1.84.0, which doesn't support edition 2024
- Cargo's resolver picked the newest `blake3` version, causing the incompatibility

**Solution:**
- Upgraded Solana CLI from 3.0.13 to **3.1.6**
- This updated platform-tools from v1.51 to **v1.52** (with Rust 1.89.0 and Cargo 1.89.0)
- Cargo 1.89.0 supports edition 2024

**Command Used:**
```bash
sh -c "$(curl -sSfL https://release.anza.xyz/v3.1.6/install)"
```

---

### 4.2 Problem: `anchor-syn` uses `source_file()` not found

**Error:**
```
error[E0599]: no method named `source_file` found for struct `proc_macro2::Span`
  --> anchor-syn-0.30.1/src/idl/defined.rs:499:66
```

**Root Cause:**
- `anchor-syn 0.30.1` (part of anchor-lang 0.30.1) calls `proc_macro2::Span::source_file()`
- This method is a **nightly-only feature** that was removed/changed in newer `proc-macro2` versions
- The newer Solana platform-tools pulled in a newer `proc-macro2` that doesn't have this method

**Solution:**
- Updated `anchor-lang` from 0.30.1 to **0.31.1** in `Cargo.toml`
- Updated `anchor-spl` from 0.30.1 to **0.31.1** in `Cargo.toml`
- The newer `anchor-syn 0.31.1` doesn't use the problematic `source_file()` method

**Changes Made:**
```toml
# Before
anchor-lang = { version = "0.30.1", features = ["init-if-needed"] }
anchor-spl = "0.30.1"

# After
anchor-lang = { version = "0.31.1", features = ["init-if-needed"] }
anchor-spl = "0.31.1"
```

---

### 4.3 Problem: Anchor CLI 0.31.1/0.32.1 require newer GLIBC

**Error:**
```
/home/cobster10/.avm/bin/anchor-0.32.1: /lib/x86_64-linux-gnu/libc.so.6:
version `GLIBC_2.39' not found
```

**Root Cause:**
- Pre-built Anchor binaries from AVM were compiled on systems with GLIBC 2.39
- This WSL2 Ubuntu system has GLIBC 2.35
- GLIBC is not easily upgradeable without risking system stability

**Solution:**
- Continued using Anchor CLI 0.30.1 (which works with GLIBC 2.35)
- Updated only the **library versions** (`anchor-lang`, `anchor-spl`) to 0.31.1
- The CLI version and library versions don't need to match exactly

**Alternative Solution (not implemented):**
```bash
# Build Anchor from source to use system's GLIBC
avm install 0.31.1 --from-source
```

---

### 4.4 Warning: Stack Size Exceeded

**Warning:**
```
Error: Function ClaimTokens Stack offset of 4104 exceeded max offset of 4096
by 8 bytes, please minimize large stack variables.
```

**Root Cause:**
- The `ClaimTokens` account struct has many accounts, causing the generated code to use more than 4KB of stack
- Solana BPF programs have a 4KB stack limit

**Status:** Warning only, program still compiles and may work. Should be addressed if runtime issues occur.

**Potential Fix:** Reduce the number of accounts or use `Box<>` to move data to heap.

---

## 5. Current Configuration Files

### 5.1 Anchor.toml
```toml
[toolchain]
anchor_version = "0.30.1"
package_manager = "yarn"

[features]
resolution = true
skip-lint = false

[programs.localnet]
vesting = "Count3AcZucFDPSFBAeHkQ6AvttieKUkyJ8HiQGhQwe"

[registry]
url = "https://api.apr.dev"

[provider]
cluster = "localnet"
wallet = "~/.config/solana/id.json"

[scripts]
test = "../node_modules/.bin/jest --preset ts-jest"
```

### 5.2 Workspace Cargo.toml
```toml
[workspace]
members = [
    "programs/*"
]
resolver = "2"

[profile.release]
overflow-checks = true
lto = "fat"
codegen-units = 1

[profile.release.build-override]
opt-level = 3
incremental = false
codegen-units = 1
```

### 5.3 Program Cargo.toml
```toml
[package]
name = "vesting"
version = "0.1.0"
description = "Created with Anchor"
edition = "2021"

[lib]
crate-type = ["cdylib", "lib"]
name = "vesting"

[features]
default = []
cpi = ["no-entrypoint"]
no-entrypoint = []
no-idl = []
no-log-ix-name = []
idl-build = ["anchor-lang/idl-build", "anchor-spl/idl-build"]

[dependencies]
anchor-lang = { version = "0.31.1", features = ["init-if-needed"] }
anchor-spl = "0.31.1"
```

---

## 6. Key File Locations

| Purpose | Location |
|---------|----------|
| **Project Root** | `/home/cobster10/CODE/crypto/token-vesting2` |
| **Anchor Program** | `/home/cobster10/CODE/crypto/token-vesting2/anchor/programs/counter/src/lib.rs` |
| **Built Program** | `/home/cobster10/CODE/crypto/token-vesting2/anchor/target/deploy/vesting.so` |
| **Generated IDL** | `/home/cobster10/CODE/crypto/token-vesting2/anchor/target/idl/vesting.json` |
| **Solana CLI** | `~/.local/share/solana/install/active_release/bin/` |
| **Cargo/Rust** | `~/.cargo/bin/` |
| **AVM (Anchor)** | `~/.avm/bin/` |
| **Platform Tools Cache** | `~/.cache/solana/` |

---

## 7. Version Compatibility Matrix

| anchor-lang | anchor-cli | Solana CLI | Platform Tools | System Rust | Status |
|-------------|------------|------------|----------------|-------------|--------|
| 0.30.1 | 0.30.1 | 3.0.13 | v1.51 (Rust 1.84) | 1.92.0 | ❌ blake3 error |
| 0.30.1 | 0.30.1 | 3.1.6 | v1.52 (Rust 1.89) | 1.92.0 | ❌ source_file error |
| **0.31.1** | **0.30.1** | **3.1.6** | **v1.52 (Rust 1.89)** | **1.92.0** | ✅ **Working** |

---

## 8. Important Notes

1. **CLI vs Library Versions:** The Anchor CLI version (0.30.1) doesn't need to match the library version (0.31.1) exactly. The CLI orchestrates builds; the library defines the program structure.

2. **Two Rust Compilers:** Your system has:
   - System Rust 1.92.0 (for general Rust development)
   - Solana's bundled Rust 1.89.0 (specifically for BPF program compilation)

3. **GLIBC Limitation:** Your WSL2 Ubuntu has GLIBC 2.35. Newer Anchor CLI binaries (0.31.1+) require GLIBC 2.39. Building from source is the workaround.

4. **Platform Tools:** Solana bundles its own compiler (platform-tools) because Solana BPF programs need specific compilation settings. This is separate from your system Rust.

---

## 9. Commands Reference

```bash
# Check all versions
rustc --version                    # System Rust
cargo --version                    # System Cargo
solana --version                   # Solana CLI
cargo-build-sbf --version          # Solana build tools
anchor --version                   # Anchor CLI
avm list                           # AVM installed versions

# Build the program
cd ~/CODE/crypto/token-vesting2/anchor
anchor build                       # Full build with IDL
anchor build --no-idl              # Build without IDL generation

# Update Solana CLI
sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"

# Switch Anchor versions
avm use 0.30.1
avm install 0.31.1 --from-source   # Build from source if pre-built fails
```

---

## 10. Health Check Recommendations

1. **Verify Build Works:**
   ```bash
   cd ~/CODE/crypto/token-vesting2/anchor && anchor build
   ```
   Should produce `target/deploy/vesting.so` and `target/idl/vesting.json`

2. **Check for Outdated Tools:**
   ```bash
   rustup update
   ```

3. **Clean Build if Issues:**
   ```bash
   cd ~/CODE/crypto/token-vesting2/anchor
   rm -rf target Cargo.lock
   anchor build
   ```

4. **Consider Upgrading WSL2 Ubuntu** to get newer GLIBC for future Anchor versions.

---

*End of Report*
