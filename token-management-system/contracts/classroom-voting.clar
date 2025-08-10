;; Classroom Voting System
;; Sistem voting digital untuk pemilihan ketua kelas
;; Terintegrasi dengan BBY Token

;; Constants
(define-constant contract-owner tx-sender)
(define-constant err-owner-only (err u200))
(define-constant err-not-registered (err u201))
(define-constant err-already-registered (err u202))
(define-constant err-already-voted (err u203))
(define-constant err-voting-not-started (err u204))
(define-constant err-voting-ended (err u205))
(define-constant err-invalid-candidate (err u206))
(define-constant err-already-candidate (err u207))
(define-constant err-no-candidates (err u208))
(define-constant err-insufficient-balance (err u209))
(define-constant err-invalid-period (err u210))

;; Data Variables
(define-data-var voting-start-block uint u0)
(define-data-var voting-end-block uint u0)
(define-data-var total-voters uint u0)
(define-data-var total-votes uint u0)
(define-data-var winner-announced bool false)

;; Data Maps
;; Track registered students
(define-map registered-students principal bool)

;; Track if student has voted
(define-map has-voted principal bool)

;; Store candidates
(define-map candidates 
  principal 
  {
    name: (string-ascii 50),
    class: (string-ascii 20),
    vote-count: uint,
    is-active: bool
  }
)

;; List of all candidates (for iteration)
(define-map candidate-list uint principal)
(define-data-var candidate-count uint u0)

;; Store each vote (for transparency)
(define-map votes 
  uint 
  {
    voter: principal,
    candidate: principal,
    block-height: uint
  }
)

;; ===== ADMIN FUNCTIONS =====

;; Set voting period (owner only)
(define-public (set-voting-period (start-block uint) (end-block uint))
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (asserts! (< start-block end-block) err-invalid-period)
    (asserts! (>= start-block block-height) err-invalid-period)
    (var-set voting-start-block start-block)
    (var-set voting-end-block end-block)
    (ok true)
  )
)

;; ===== REGISTRATION FUNCTIONS =====

;; Register student as voter (requires 1 BBY token)
(define-public (register-student)
  (let
    (
      (student tx-sender)
      (token-balance (unwrap! (contract-call? .simple-token get-balance student) err-insufficient-balance))
    )
    ;; Check if student has at least 1 BBY token
    (asserts! (>= token-balance u1000000) err-insufficient-balance) ;; 1 token with 6 decimals
    
    ;; Check if not already registered
    (asserts! (is-none (map-get? registered-students student)) err-already-registered)
    
    ;; Register the student
    (map-set registered-students student true)
    (var-set total-voters (+ (var-get total-voters) u1))
    
    (ok true)
  )
)

;; Add candidate for election
(define-public (add-candidate (candidate principal) (name (string-ascii 50)) (class (string-ascii 20)))
  (let
    (
      (current-count (var-get candidate-count))
    )
    ;; Only registered students can be candidates
    (asserts! (is-some (map-get? registered-students candidate)) err-not-registered)
    
    ;; Check if not already a candidate
    (asserts! (is-none (map-get? candidates candidate)) err-already-candidate)
    
    ;; Add candidate
    (map-set candidates candidate {
      name: name,
      class: class,
      vote-count: u0,
      is-active: true
    })
    
    ;; Add to candidate list for iteration
    (map-set candidate-list current-count candidate)
    (var-set candidate-count (+ current-count u1))
    
    (ok true)
  )
)

;; ===== VOTING FUNCTIONS =====

;; Main voting function
(define-public (vote (candidate principal))
  (let
    (
      (voter tx-sender)
      (current-block block-height)
      (vote-id (var-get total-votes))
    )
    ;; Check if voter is registered
    (asserts! (is-some (map-get? registered-students voter)) err-not-registered)
    
    ;; Check if voting period is active
    (asserts! (>= current-block (var-get voting-start-block)) err-voting-not-started)
    (asserts! (<= current-block (var-get voting-end-block)) err-voting-ended)
    
    ;; Check if voter hasn't voted yet
    (asserts! (is-none (map-get? has-voted voter)) err-already-voted)
    
    ;; Check if candidate exists and is active
    (let
      (
        (candidate-data (unwrap! (map-get? candidates candidate) err-invalid-candidate))
      )
      (asserts! (get is-active candidate-data) err-invalid-candidate)
      
      ;; Record the vote
      (map-set has-voted voter true)
      
      ;; Update candidate vote count
      (map-set candidates candidate 
        (merge candidate-data {
          vote-count: (+ (get vote-count candidate-data) u1)
        })
      )
      
      ;; Store vote details for transparency
      (map-set votes vote-id {
        voter: voter,
        candidate: candidate,
        block-height: current-block
      })
      
      (var-set total-votes (+ vote-id u1))
      
      (ok true)
    )
  )
)

;; ===== RESULT FUNCTIONS =====

;; Get winner (can be called after voting ends)
(define-read-only (get-winner)
  (let
    (
      (current-block block-height)
    )
    ;; Check if voting has ended
    (asserts! (> current-block (var-get voting-end-block)) err-voting-not-started)
    
    ;; Check if there are candidates
    (asserts! (> (var-get candidate-count) u0) err-no-candidates)
    
    ;; Find candidate with most votes
    (let
      (
        (winner-data (fold find-max-votes 
          (list u0 u1 u2 u3 u4 u5 u6 u7 u8 u9) ;; Support up to 10 candidates
          {max-votes: u0, winner: contract-owner}
        ))
      )
      (ok (get winner winner-data))
    )
  )
)

;; Helper function to find candidate with max votes
(define-private (find-max-votes (index uint) (acc {max-votes: uint, winner: principal}))
  (if (< index (var-get candidate-count))
    (match (map-get? candidate-list index)
      candidate-principal
        (match (map-get? candidates candidate-principal)
          candidate-data
            (if (> (get vote-count candidate-data) (get max-votes acc))
              {max-votes: (get vote-count candidate-data), winner: candidate-principal}
              acc
            )
          acc
        )
      acc
    )
    acc
  )
)

;; Announce winner (owner only, after voting ends)
(define-public (announce-winner)
  (begin
    (asserts! (is-eq tx-sender contract-owner) err-owner-only)
    (asserts! (> block-height (var-get voting-end-block)) err-voting-not-started)
    
    (var-set winner-announced true)
    
    ;; Get the winner
    (let
      (
        (winner (unwrap! (get-winner) err-no-candidates))
      )
      ;; Could mint special NFT or transfer bonus tokens to winner here
      (ok winner)
    )
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Get voting status
(define-read-only (get-voting-status)
  (ok {
    start-block: (var-get voting-start-block),
    end-block: (var-get voting-end-block),
    total-voters: (var-get total-voters),
    total-votes: (var-get total-votes),
    winner-announced: (var-get winner-announced),
    current-block: block-height
  })
)

;; Check if student is registered
(define-read-only (is-registered (student principal))
  (ok (is-some (map-get? registered-students student)))
)

;; Check if student has voted
(define-read-only (has-student-voted (student principal))
  (ok (is-some (map-get? has-voted student)))
)

;; Get candidate info
(define-read-only (get-candidate-info (candidate principal))
  (ok (map-get? candidates candidate))
)

;; Get vote details by ID
(define-read-only (get-vote-details (vote-id uint))
  (ok (map-get? votes vote-id))
)

;; Get all candidates count
(define-read-only (get-candidates-count)
  (ok (var-get candidate-count))
)

;; Get candidate by index
(define-read-only (get-candidate-by-index (index uint))
  (match (map-get? candidate-list index)
    candidate-principal
      (match (map-get? candidates candidate-principal)
        candidate-data
          (ok (some {
            principal: candidate-principal,
            name: (get name candidate-data),
            class: (get class candidate-data),
            vote-count: (get vote-count candidate-data),
            is-active: (get is-active candidate-data)
          }))
        (ok none)
      )
    (ok none)
  )
)