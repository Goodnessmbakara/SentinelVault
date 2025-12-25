
;; Sentinel Vault
;; A Keep-Alive / Dead Man's Switch for Stacks Assets (STX + SIP-010 Tokens)

;; SIP-010 Trait Definition (Standard Fungible Token)
(define-trait sip-010-trait
  (
    (transfer (uint principal principal (optional (buff 34))) (response bool uint))
    (get-name () (response (string-ascii 32) uint))
    (get-symbol () (response (string-ascii 32) uint))
    (get-decimals () (response uint uint))
    (get-balance (principal) (response uint uint))
    (get-total-supply () (response uint uint))
    (get-token-uri () (response (optional (string-utf8 256)) uint))
  )
)

;; Error Codes
(define-constant ERR-ALREADY-EXISTS (err u100))
(define-constant ERR-NOT-FOUND (err u101))
(define-constant ERR-NOT-AUTHORIZED (err u102))
(define-constant ERR-STILL-ACTIVE (err u103))
(define-constant ERR-INVALID-TIMEOUT (err u104))

;; Min timeout (approx 1 day in blocks, assuming ~10 min blocks)
(define-constant MIN-TIMEOUT u144) 

;; Data Maps

;; STX Map
(define-map Vaults principal
    {
        beneficiary: principal,
        balance: uint,
        last-ping: uint,
        timeout: uint
    }
)

;; SIP-010 Token Map
(define-map TokenVaults 
    { owner: principal, token: principal }
    {
        beneficiary: principal,
        balance: uint,
        last-ping: uint,
        timeout: uint
    }
)

;; Read-only functions

(define-read-only (get-vault (owner principal))
    (map-get? Vaults owner)
)

(define-read-only (get-token-vault (owner principal) (token principal))
    (map-get? TokenVaults { owner: owner, token: token })
)

;; Public Functions - STX

(define-public (deposit (beneficiary principal) (timeout uint) (amount uint))
    (let
        (
            (sender tx-sender)
            (existing-vault (map-get? Vaults sender))
        )
        (asserts! (is-none existing-vault) ERR-ALREADY-EXISTS)
        (asserts! (>= timeout MIN-TIMEOUT) ERR-INVALID-TIMEOUT)
        
        ;; Transfer STX to contract
        (try! (stx-transfer? amount sender (as-contract tx-sender)))
        
        ;; Register Vault
        (map-set Vaults sender
            {
                beneficiary: beneficiary,
                balance: amount,
                last-ping: block-height,
                timeout: timeout
            }
        )
        (ok true)
    )
)

(define-public (ping)
    (let
        (
            (sender tx-sender)
            (vault (unwrap! (map-get? Vaults sender) ERR-NOT-FOUND))
        )
        (map-set Vaults sender
            (merge vault { last-ping: block-height })
        )
        (ok true)
    )
)

(define-public (withdraw)
    (let
        (
            (sender tx-sender)
            (vault (unwrap! (map-get? Vaults sender) ERR-NOT-FOUND))
            (amount (get balance vault))
        )
        ;; Transfer back
        (try! (as-contract (stx-transfer? amount tx-sender sender)))
        
        ;; Delete vault
        (map-delete Vaults sender)
        (ok true)
    )
)

(define-public (claim (owner principal))
    (let
        (
            (vault (unwrap! (map-get? Vaults owner) ERR-NOT-FOUND))
            (beneficiary (get beneficiary vault))
            (last-ping (get last-ping vault))
            (timeout (get timeout vault))
            (balance (get balance vault))
        )
        (asserts! (> block-height (+ last-ping timeout)) ERR-STILL-ACTIVE)
        
        ;; Transfer to beneficiary
        (try! (as-contract (stx-transfer? balance tx-sender beneficiary)))
        
        ;; Delete vault
        (map-delete Vaults owner)
        (ok true)
    )
)

;; Public Functions - SIP-010 Tokens

(define-public (deposit-token (token <sip-010-trait>) (beneficiary principal) (timeout uint) (amount uint))
    (let
        (
            (sender tx-sender)
            (token-principal (contract-of token))
            (existing-vault (map-get? TokenVaults { owner: sender, token: token-principal }))
        )
        (asserts! (is-none existing-vault) ERR-ALREADY-EXISTS)
        (asserts! (>= timeout MIN-TIMEOUT) ERR-INVALID-TIMEOUT)

        ;; Transfer Token to contract
        (try! (contract-call? token transfer amount sender (as-contract tx-sender) none))

        ;; Register Token Vault
        (map-set TokenVaults { owner: sender, token: token-principal }
            {
                beneficiary: beneficiary,
                balance: amount,
                last-ping: block-height,
                timeout: timeout
            }
        )
        (ok true)
    )
)

(define-public (ping-token (token <sip-010-trait>))
    (let
        (
            (sender tx-sender)
            (token-principal (contract-of token))
            (vault (unwrap! (map-get? TokenVaults { owner: sender, token: token-principal }) ERR-NOT-FOUND))
        )
        (map-set TokenVaults { owner: sender, token: token-principal }
            (merge vault { last-ping: block-height })
        )
        (ok true)
    )
)

(define-public (withdraw-token (token <sip-010-trait>))
    (let
        (
            (sender tx-sender)
            (token-principal (contract-of token))
            (vault (unwrap! (map-get? TokenVaults { owner: sender, token: token-principal }) ERR-NOT-FOUND))
            (amount (get balance vault))
        )
        ;; Transfer Token back to owner
        (try! (as-contract (contract-call? token transfer amount tx-sender sender none)))

        ;; Delete vault
        (map-delete TokenVaults { owner: sender, token: token-principal })
        (ok true)
    )
)

(define-public (claim-token (owner principal) (token <sip-010-trait>))
    (let
        (
            (token-principal (contract-of token))
            (vault (unwrap! (map-get? TokenVaults { owner: owner, token: token-principal }) ERR-NOT-FOUND))
            (beneficiary (get beneficiary vault))
            (last-ping (get last-ping vault))
            (timeout (get timeout vault))
            (balance (get balance vault))
        )
        (asserts! (> block-height (+ last-ping timeout)) ERR-STILL-ACTIVE)

        ;; Transfer Token to beneficiary
        (try! (as-contract (contract-call? token transfer balance tx-sender beneficiary none)))

        ;; Delete vault
        (map-delete TokenVaults { owner: owner, token: token-principal })
        (ok true)
    )
)
