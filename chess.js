// Chess pieces using Unicode symbols
const PIECES = {
    white: {
        king: '♔',
        queen: '♕',
        rook: '♖',
        bishop: '♗',
        knight: '♘',
        pawn: '♙'
    },
    black: {
        king: '♚',
        queen: '♛',
        rook: '♜',
        bishop: '♝',
        knight: '♞',
        pawn: '♟'
    }
};

// Game state
let gameState = {
    board: [],
    currentPlayer: 'white',
    selectedSquare: null,
    validMoves: [],
    moveHistory: [],
    capturedPieces: { white: [], black: [] },
    isGameOver: false,
    hasWhiteKingMoved: false,
    hasBlackKingMoved: false,
    hasWhiteRookLeftMoved: false,
    hasWhiteRookRightMoved: false,
    hasBlackRookLeftMoved: false,
    hasBlackRookRightMoved: false,
    enPassantTarget: null
};

// Initialize the game
function initGame() {
    createBoard();
    setupPieces();
    renderBoard();
    updateGameInfo();
}

// Create the chess board (8x8 grid)
function createBoard() {
    gameState.board = [];
    for (let row = 0; row < 8; row++) {
        gameState.board[row] = [];
        for (let col = 0; col < 8; col++) {
            gameState.board[row][col] = null;
        }
    }
}

// Setup initial pieces on the board
function setupPieces() {
    // Setup black pieces
    gameState.board[0][0] = { type: 'rook', color: 'black', symbol: PIECES.black.rook };
    gameState.board[0][1] = { type: 'knight', color: 'black', symbol: PIECES.black.knight };
    gameState.board[0][2] = { type: 'bishop', color: 'black', symbol: PIECES.black.bishop };
    gameState.board[0][3] = { type: 'queen', color: 'black', symbol: PIECES.black.queen };
    gameState.board[0][4] = { type: 'king', color: 'black', symbol: PIECES.black.king };
    gameState.board[0][5] = { type: 'bishop', color: 'black', symbol: PIECES.black.bishop };
    gameState.board[0][6] = { type: 'knight', color: 'black', symbol: PIECES.black.knight };
    gameState.board[0][7] = { type: 'rook', color: 'black', symbol: PIECES.black.rook };

    for (let col = 0; col < 8; col++) {
        gameState.board[1][col] = { type: 'pawn', color: 'black', symbol: PIECES.black.pawn };
    }

    // Setup white pieces
    gameState.board[7][0] = { type: 'rook', color: 'white', symbol: PIECES.white.rook };
    gameState.board[7][1] = { type: 'knight', color: 'white', symbol: PIECES.white.knight };
    gameState.board[7][2] = { type: 'bishop', color: 'white', symbol: PIECES.white.bishop };
    gameState.board[7][3] = { type: 'queen', color: 'white', symbol: PIECES.white.queen };
    gameState.board[7][4] = { type: 'king', color: 'white', symbol: PIECES.white.king };
    gameState.board[7][5] = { type: 'bishop', color: 'white', symbol: PIECES.white.bishop };
    gameState.board[7][6] = { type: 'knight', color: 'white', symbol: PIECES.white.knight };
    gameState.board[7][7] = { type: 'rook', color: 'white', symbol: PIECES.white.rook };

    for (let col = 0; col < 8; col++) {
        gameState.board[6][col] = { type: 'pawn', color: 'white', symbol: PIECES.white.pawn };
    }
}

// Render the chess board to the DOM
function renderBoard() {
    const boardElement = document.getElementById('chess-board');
    boardElement.innerHTML = '';

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement('div');
            square.className = 'square';
            square.className += (row + col) % 2 === 0 ? ' light' : ' dark';
            square.dataset.row = row;
            square.dataset.col = col;

            const piece = gameState.board[row][col];
            if (piece) {
                square.innerHTML = `<span class="piece">${piece.symbol}</span>`;
                square.classList.add('has-piece');
            }

            square.addEventListener('click', () => handleSquareClick(row, col));
            boardElement.appendChild(square);
        }
    }

    highlightSelectedSquare();
    highlightValidMoves();
}

// Handle square click events
function handleSquareClick(row, col) {
    if (gameState.isGameOver) return;

    const piece = gameState.board[row][col];
    const clickedSquare = { row, col };

    // If a square is already selected
    if (gameState.selectedSquare) {
        const isValidMove = gameState.validMoves.some(
            move => move.row === row && move.col === col
        );

        if (isValidMove) {
            makeMove(gameState.selectedSquare, clickedSquare);
            gameState.selectedSquare = null;
            gameState.validMoves = [];
        } else if (piece && piece.color === gameState.currentPlayer) {
            // Select a different piece of the same color
            gameState.selectedSquare = clickedSquare;
            gameState.validMoves = getValidMoves(row, col);
        } else {
            // Deselect
            gameState.selectedSquare = null;
            gameState.validMoves = [];
        }
    } else {
        // Select a piece
        if (piece && piece.color === gameState.currentPlayer) {
            gameState.selectedSquare = clickedSquare;
            gameState.validMoves = getValidMoves(row, col);
        }
    }

    renderBoard();
    updateGameInfo();
}

// Get all valid moves for a piece at the given position
function getValidMoves(row, col) {
    const piece = gameState.board[row][col];
    if (!piece) return [];

    let moves = [];

    switch (piece.type) {
        case 'pawn':
            moves = getPawnMoves(row, col, piece.color);
            break;
        case 'rook':
            moves = getRookMoves(row, col, piece.color);
            break;
        case 'knight':
            moves = getKnightMoves(row, col, piece.color);
            break;
        case 'bishop':
            moves = getBishopMoves(row, col, piece.color);
            break;
        case 'queen':
            moves = getQueenMoves(row, col, piece.color);
            break;
        case 'king':
            moves = getKingMoves(row, col, piece.color);
            break;
    }

    // Filter out moves that would put the king in check
    return moves.filter(move => !wouldBeInCheck(piece.color, { row, col }, move));
}

// Pawn movement logic
function getPawnMoves(row, col, color) {
    const moves = [];
    const direction = color === 'white' ? -1 : 1;
    const startRow = color === 'white' ? 6 : 1;

    // Move forward one square
    if (isValidSquare(row + direction, col) && !gameState.board[row + direction][col]) {
        moves.push({ row: row + direction, col });

        // Move forward two squares from starting position
        if (row === startRow && !gameState.board[row + 2 * direction][col]) {
            moves.push({ row: row + 2 * direction, col });
        }
    }

    // Capture diagonally
    for (let dcol of [-1, 1]) {
        const newRow = row + direction;
        const newCol = col + dcol;
        if (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (targetPiece && targetPiece.color !== color) {
                moves.push({ row: newRow, col: newCol });
            }
            // En passant
            if (gameState.enPassantTarget &&
                gameState.enPassantTarget.row === newRow &&
                gameState.enPassantTarget.col === newCol) {
                moves.push({ row: newRow, col: newCol });
            }
        }
    }

    return moves;
}

// Rook movement logic
function getRookMoves(row, col, color) {
    const moves = [];
    const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];

    for (let [drow, dcol] of directions) {
        let newRow = row + drow;
        let newCol = col + dcol;

        while (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (!targetPiece) {
                moves.push({ row: newRow, col: newCol });
            } else {
                if (targetPiece.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
                break;
            }
            newRow += drow;
            newCol += dcol;
        }
    }

    return moves;
}

// Knight movement logic
function getKnightMoves(row, col, color) {
    const moves = [];
    const knightMoves = [
        [2, 1], [2, -1], [-2, 1], [-2, -1],
        [1, 2], [1, -2], [-1, 2], [-1, -2]
    ];

    for (let [drow, dcol] of knightMoves) {
        const newRow = row + drow;
        const newCol = col + dcol;

        if (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (!targetPiece || targetPiece.color !== color) {
                moves.push({ row: newRow, col: newCol });
            }
        }
    }

    return moves;
}

// Bishop movement logic
function getBishopMoves(row, col, color) {
    const moves = [];
    const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

    for (let [drow, dcol] of directions) {
        let newRow = row + drow;
        let newCol = col + dcol;

        while (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (!targetPiece) {
                moves.push({ row: newRow, col: newCol });
            } else {
                if (targetPiece.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
                break;
            }
            newRow += drow;
            newCol += dcol;
        }
    }

    return moves;
}

// Queen movement logic (combination of rook and bishop)
function getQueenMoves(row, col, color) {
    return [...getRookMoves(row, col, color), ...getBishopMoves(row, col, color)];
}

// King movement logic
function getKingMoves(row, col, color) {
    const moves = [];
    const directions = [
        [0, 1], [0, -1], [1, 0], [-1, 0],
        [1, 1], [1, -1], [-1, 1], [-1, -1]
    ];

    for (let [drow, dcol] of directions) {
        const newRow = row + drow;
        const newCol = col + dcol;

        if (isValidSquare(newRow, newCol)) {
            const targetPiece = gameState.board[newRow][newCol];
            if (!targetPiece || targetPiece.color !== color) {
                moves.push({ row: newRow, col: newCol });
            }
        }
    }

    // Castling
    if (canCastle(color, 'kingside')) {
        moves.push({ row, col: col + 2 });
    }
    if (canCastle(color, 'queenside')) {
        moves.push({ row, col: col - 2 });
    }

    return moves;
}

// Check if castling is possible
function canCastle(color, side) {
    const row = color === 'white' ? 7 : 0;
    const kingCol = 4;

    if (color === 'white' && gameState.hasWhiteKingMoved) return false;
    if (color === 'black' && gameState.hasBlackKingMoved) return false;
    if (isKingInCheck(color)) return false;

    if (side === 'kingside') {
        if (color === 'white' && gameState.hasWhiteRookRightMoved) return false;
        if (color === 'black' && gameState.hasBlackRookRightMoved) return false;

        // Check if squares are empty
        if (gameState.board[row][5] || gameState.board[row][6]) return false;

        // Check if squares are not under attack
        if (wouldBeInCheck(color, { row, col: kingCol }, { row, col: 5 })) return false;
        if (wouldBeInCheck(color, { row, col: kingCol }, { row, col: 6 })) return false;

        return true;
    } else { // queenside
        if (color === 'white' && gameState.hasWhiteRookLeftMoved) return false;
        if (color === 'black' && gameState.hasBlackRookLeftMoved) return false;

        // Check if squares are empty
        if (gameState.board[row][1] || gameState.board[row][2] || gameState.board[row][3]) return false;

        // Check if squares are not under attack
        if (wouldBeInCheck(color, { row, col: kingCol }, { row, col: 3 })) return false;
        if (wouldBeInCheck(color, { row, col: kingCol }, { row, col: 2 })) return false;

        return true;
    }
}

// Check if a square is valid (within board bounds)
function isValidSquare(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
}

// Make a move
function makeMove(from, to) {
    const piece = gameState.board[from.row][from.col];
    const capturedPiece = gameState.board[to.row][to.col];

    // Save move to history
    gameState.moveHistory.push({
        from: { ...from },
        to: { ...to },
        piece: { ...piece },
        capturedPiece: capturedPiece ? { ...capturedPiece } : null,
        enPassantTarget: gameState.enPassantTarget,
        castlingState: {
            hasWhiteKingMoved: gameState.hasWhiteKingMoved,
            hasBlackKingMoved: gameState.hasBlackKingMoved,
            hasWhiteRookLeftMoved: gameState.hasWhiteRookLeftMoved,
            hasWhiteRookRightMoved: gameState.hasWhiteRookRightMoved,
            hasBlackRookLeftMoved: gameState.hasBlackRookLeftMoved,
            hasBlackRookRightMoved: gameState.hasBlackRookRightMoved
        }
    });

    // Handle en passant capture
    if (piece.type === 'pawn' && gameState.enPassantTarget &&
        to.row === gameState.enPassantTarget.row && to.col === gameState.enPassantTarget.col) {
        const capturedPawnRow = piece.color === 'white' ? to.row + 1 : to.row - 1;
        const capturedPawn = gameState.board[capturedPawnRow][to.col];
        gameState.capturedPieces[capturedPawn.color].push(capturedPawn.symbol);
        gameState.board[capturedPawnRow][to.col] = null;
        gameState.moveHistory[gameState.moveHistory.length - 1].enPassantCapture = {
            row: capturedPawnRow,
            col: to.col,
            piece: capturedPawn
        };
    }

    // Handle castling
    if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
        const rookFromCol = to.col > from.col ? 7 : 0;
        const rookToCol = to.col > from.col ? 5 : 3;
        const rook = gameState.board[from.row][rookFromCol];
        gameState.board[from.row][rookToCol] = rook;
        gameState.board[from.row][rookFromCol] = null;
    }

    // Update castling rights
    if (piece.type === 'king') {
        if (piece.color === 'white') gameState.hasWhiteKingMoved = true;
        else gameState.hasBlackKingMoved = true;
    }
    if (piece.type === 'rook') {
        if (piece.color === 'white') {
            if (from.col === 0) gameState.hasWhiteRookLeftMoved = true;
            if (from.col === 7) gameState.hasWhiteRookRightMoved = true;
        } else {
            if (from.col === 0) gameState.hasBlackRookLeftMoved = true;
            if (from.col === 7) gameState.hasBlackRookRightMoved = true;
        }
    }

    // Update en passant target
    if (piece.type === 'pawn' && Math.abs(to.row - from.row) === 2) {
        gameState.enPassantTarget = {
            row: (from.row + to.row) / 2,
            col: from.col
        };
    } else {
        gameState.enPassantTarget = null;
    }

    // Move the piece
    gameState.board[to.row][to.col] = piece;
    gameState.board[from.row][from.col] = null;

    // Handle pawn promotion
    if (piece.type === 'pawn' && (to.row === 0 || to.row === 7)) {
        promotePawn(to.row, to.col);
    }

    // Handle captured piece
    if (capturedPiece) {
        gameState.capturedPieces[capturedPiece.color].push(capturedPiece.symbol);
    }

    // Switch player
    gameState.currentPlayer = gameState.currentPlayer === 'white' ? 'black' : 'white';

    // Check for checkmate or stalemate
    if (isCheckmate(gameState.currentPlayer)) {
        gameState.isGameOver = true;
        const winner = gameState.currentPlayer === 'white' ? 'Black' : 'White';
        document.getElementById('game-status').textContent = `Checkmate! ${winner} wins!`;
    } else if (isStalemate(gameState.currentPlayer)) {
        gameState.isGameOver = true;
        document.getElementById('game-status').textContent = 'Stalemate! Game is a draw.';
    } else if (isKingInCheck(gameState.currentPlayer)) {
        document.getElementById('game-status').textContent = 'Check!';
    } else {
        document.getElementById('game-status').textContent = 'Game in progress';
    }

    renderCapturedPieces();
}

// Promote a pawn
function promotePawn(row, col) {
    const piece = gameState.board[row][col];
    // Auto-promote to queen (you could add a choice dialog here)
    piece.type = 'queen';
    piece.symbol = piece.color === 'white' ? PIECES.white.queen : PIECES.black.queen;
}

// Check if the king would be in check after a move
function wouldBeInCheck(color, from, to) {
    // Simulate the move
    const originalPiece = gameState.board[to.row][to.col];
    const movingPiece = gameState.board[from.row][from.col];
    gameState.board[to.row][to.col] = movingPiece;
    gameState.board[from.row][from.col] = null;

    const inCheck = isKingInCheck(color);

    // Undo the move
    gameState.board[from.row][from.col] = movingPiece;
    gameState.board[to.row][to.col] = originalPiece;

    return inCheck;
}

// Check if the king is in check
function isKingInCheck(color) {
    // Find the king
    let kingPos = null;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = gameState.board[row][col];
            if (piece && piece.type === 'king' && piece.color === color) {
                kingPos = { row, col };
                break;
            }
        }
        if (kingPos) break;
    }

    if (!kingPos) return false;

    // Check if any opponent piece can attack the king
    const opponentColor = color === 'white' ? 'black' : 'white';
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = gameState.board[row][col];
            if (piece && piece.color === opponentColor) {
                const moves = getPieceMoves(row, col, piece);
                if (moves.some(move => move.row === kingPos.row && move.col === kingPos.col)) {
                    return true;
                }
            }
        }
    }

    return false;
}

// Get piece moves without check validation (to avoid infinite recursion)
function getPieceMoves(row, col, piece) {
    switch (piece.type) {
        case 'pawn':
            return getPawnMoves(row, col, piece.color);
        case 'rook':
            return getRookMoves(row, col, piece.color);
        case 'knight':
            return getKnightMoves(row, col, piece.color);
        case 'bishop':
            return getBishopMoves(row, col, piece.color);
        case 'queen':
            return getQueenMoves(row, col, piece.color);
        case 'king':
            // Get basic king moves without castling
            const moves = [];
            const directions = [
                [0, 1], [0, -1], [1, 0], [-1, 0],
                [1, 1], [1, -1], [-1, 1], [-1, -1]
            ];
            for (let [drow, dcol] of directions) {
                const newRow = row + drow;
                const newCol = col + dcol;
                if (isValidSquare(newRow, newCol)) {
                    const targetPiece = gameState.board[newRow][newCol];
                    if (!targetPiece || targetPiece.color !== piece.color) {
                        moves.push({ row: newRow, col: newCol });
                    }
                }
            }
            return moves;
    }
    return [];
}

// Check for checkmate
function isCheckmate(color) {
    if (!isKingInCheck(color)) return false;
    return !hasAnyValidMoves(color);
}

// Check for stalemate
function isStalemate(color) {
    if (isKingInCheck(color)) return false;
    return !hasAnyValidMoves(color);
}

// Check if a player has any valid moves
function hasAnyValidMoves(color) {
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = gameState.board[row][col];
            if (piece && piece.color === color) {
                const validMoves = getValidMoves(row, col);
                if (validMoves.length > 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

// Highlight the selected square
function highlightSelectedSquare() {
    if (gameState.selectedSquare) {
        const { row, col } = gameState.selectedSquare;
        const square = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (square) {
            square.classList.add('selected');
        }
    }
}

// Highlight valid moves
function highlightValidMoves() {
    gameState.validMoves.forEach(move => {
        const square = document.querySelector(`[data-row="${move.row}"][data-col="${move.col}"]`);
        if (square) {
            square.classList.add('valid-move');
        }
    });
}

// Update game information display
function updateGameInfo() {
    const currentPlayerText = gameState.currentPlayer === 'white' ? "White's Turn" : "Black's Turn";
    document.getElementById('current-player').textContent = currentPlayerText;
}

// Render captured pieces
function renderCapturedPieces() {
    const capturedWhiteElement = document.getElementById('captured-white');
    const capturedBlackElement = document.getElementById('captured-black');

    capturedWhiteElement.innerHTML = gameState.capturedPieces.white
        .map(piece => `<span class="captured-piece">${piece}</span>`)
        .join('');

    capturedBlackElement.innerHTML = gameState.capturedPieces.black
        .map(piece => `<span class="captured-piece">${piece}</span>`)
        .join('');
}

// Reset the game
function resetGame() {
    gameState = {
        board: [],
        currentPlayer: 'white',
        selectedSquare: null,
        validMoves: [],
        moveHistory: [],
        capturedPieces: { white: [], black: [] },
        isGameOver: false,
        hasWhiteKingMoved: false,
        hasBlackKingMoved: false,
        hasWhiteRookLeftMoved: false,
        hasWhiteRookRightMoved: false,
        hasBlackRookLeftMoved: false,
        hasBlackRookRightMoved: false,
        enPassantTarget: null
    };
    initGame();
    renderCapturedPieces();
    document.getElementById('game-status').textContent = 'Game in progress';
}

// Undo last move
function undoMove() {
    if (gameState.moveHistory.length === 0) return;

    const lastMove = gameState.moveHistory.pop();

    // Restore the piece to its original position
    gameState.board[lastMove.from.row][lastMove.from.col] = lastMove.piece;
    gameState.board[lastMove.to.row][lastMove.to.col] = lastMove.capturedPiece;

    // Restore en passant capture
    if (lastMove.enPassantCapture) {
        gameState.board[lastMove.enPassantCapture.row][lastMove.enPassantCapture.col] =
            lastMove.enPassantCapture.piece;
        const capturedColor = lastMove.enPassantCapture.piece.color;
        gameState.capturedPieces[capturedColor].pop();
    }

    // Restore castling
    if (lastMove.piece.type === 'king' && Math.abs(lastMove.to.col - lastMove.from.col) === 2) {
        const rookFromCol = lastMove.to.col > lastMove.from.col ? 5 : 3;
        const rookToCol = lastMove.to.col > lastMove.from.col ? 7 : 0;
        const rook = gameState.board[lastMove.from.row][rookFromCol];
        gameState.board[lastMove.from.row][rookToCol] = rook;
        gameState.board[lastMove.from.row][rookFromCol] = null;
    }

    // Restore captured piece
    if (lastMove.capturedPiece && !lastMove.enPassantCapture) {
        gameState.capturedPieces[lastMove.capturedPiece.color].pop();
    }

    // Restore castling rights
    gameState.hasWhiteKingMoved = lastMove.castlingState.hasWhiteKingMoved;
    gameState.hasBlackKingMoved = lastMove.castlingState.hasBlackKingMoved;
    gameState.hasWhiteRookLeftMoved = lastMove.castlingState.hasWhiteRookLeftMoved;
    gameState.hasWhiteRookRightMoved = lastMove.castlingState.hasWhiteRookRightMoved;
    gameState.hasBlackRookLeftMoved = lastMove.castlingState.hasBlackRookLeftMoved;
    gameState.hasBlackRookRightMoved = lastMove.castlingState.hasBlackRookRightMoved;

    // Restore en passant target
    gameState.enPassantTarget = lastMove.enPassantTarget;

    // Switch player back
    gameState.currentPlayer = gameState.currentPlayer === 'white' ? 'black' : 'white';

    // Reset game over state
    gameState.isGameOver = false;

    // Clear selection
    gameState.selectedSquare = null;
    gameState.validMoves = [];

    renderBoard();
    updateGameInfo();
    renderCapturedPieces();
    document.getElementById('game-status').textContent = 'Game in progress';
}

// Event listeners
document.getElementById('reset-button').addEventListener('click', resetGame);
document.getElementById('undo-button').addEventListener('click', undoMove);

// Initialize the game when the page loads
initGame();
