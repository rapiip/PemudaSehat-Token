(impl-trait .sip-010-trait.sip010-ft-trait)

;; Definisikan token dengan batas suplai maksimum (1.000.000.000 PSHT, 6 desimal)
(define-constant MAX-SUPPLY u1000000000000000)
(define-fungible-token psht-token MAX-SUPPLY)

;; Storage
(define-data-var owner principal tx-sender)
(define-data-var pending-owner (optional principal) none)
(define-map minters { who: principal } { ok: bool })

;; Konstanta error
(define-constant ERR-NOT-OWNER (err u100))
(define-constant ERR-NOT-MINTER (err u101))
(define-constant ERR-NOT-SENDER (err u102))
(define-constant ERR-INVALID-AMOUNT (err u103))
(define-constant ERR-NOT-PENDING-OWNER (err u104))
(define-constant ERR-MAX-SUPPLY-EXCEEDED (err u105))

;; Metadata
(define-constant token-name "PemudaSehat Token")
(define-constant token-symbol "PSHT")
(define-constant token-decimals u6)
(define-constant token-uri u"https://raw.githubusercontent.com/rapiip/PemudaSehat-Token/main/token-management-system/frontend/public/token.json")

;; Helpers
(define-read-only (is-owner (p principal)) (is-eq p (var-get owner)))
(define-read-only (get-pending-owner) (var-get pending-owner))
(define-read-only (is-minter (p principal)) (is-some (map-get? minters { who: p })))

;; SIP-010 views
(define-read-only (get-name) (ok token-name))
(define-read-only (get-symbol) (ok token-symbol))
(define-read-only (get-decimals) (ok token-decimals))
(define-read-only (get-balance (user principal)) (ok (ft-get-balance psht-token user)))
(define-read-only (get-total-supply) (ok (ft-get-supply psht-token)))
(define-read-only (get-token-uri) (ok (some token-uri)))

;; Transfer standar SIP-010 (memancarkan memo bila tersedia)
(define-public (transfer (amount uint) (from principal) (to principal) (memo (optional (buff 34))))
  (begin
    (asserts! (> amount u0) ERR-INVALID-AMOUNT)
    (asserts! (is-eq from tx-sender) ERR-NOT-SENDER)
    (try! (ft-transfer? psht-token amount from to))
    (match memo to-print (print to-print) 0x)
    (ok true)
  )
)

;; Admin ops: two-step ownership transfer agar salah ketik principal tidak mengunci kontrak
(define-public (propose-owner (new-owner principal))
  (begin
    (asserts! (is-owner tx-sender) ERR-NOT-OWNER)
    (var-set pending-owner (some new-owner))
    (ok true)
  )
)

(define-public (accept-owner)
  (let ((candidate (unwrap! (var-get pending-owner) ERR-NOT-PENDING-OWNER)))
    (asserts! (is-eq tx-sender candidate) ERR-NOT-PENDING-OWNER)
    (var-set owner candidate)
    (var-set pending-owner none)
    (ok true)
  )
)

(define-public (set-minter (who principal) (allowed bool))
  (begin
    (asserts! (is-owner tx-sender) ERR-NOT-OWNER)
    (if allowed
      (map-set minters { who: who } { ok: true })
      (map-delete minters { who: who })
    )
    (ok true)
  )
)

;; Mint: hanya owner atau minter terotorisasi dan tidak melewati MAX-SUPPLY
(define-public (mint (amount uint) (to principal))
  (begin
    (asserts! (> amount u0) ERR-INVALID-AMOUNT)
    (asserts! (or (is-owner tx-sender) (is-minter tx-sender)) ERR-NOT-MINTER)
    (asserts! (<= (+ (ft-get-supply psht-token) amount) MAX-SUPPLY) ERR-MAX-SUPPLY-EXCEEDED)
    (ft-mint? psht-token amount to)
  )
)

;; Burn: hanya oleh pemilik saldo sendiri
(define-public (burn (amount uint) (from principal))
  (begin
    (asserts! (> amount u0) ERR-INVALID-AMOUNT)
    (asserts! (is-eq from tx-sender) ERR-NOT-SENDER)
    (ft-burn? psht-token amount from)
  )
)
