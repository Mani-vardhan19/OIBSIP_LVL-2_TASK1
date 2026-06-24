document.addEventListener('DOMContentLoaded', () => {
    const expressionDisplay = document.getElementById('expression-display');
    const resultDisplay = document.getElementById('result-display');

    let currentInput = '';
    let expression = [];
    let isErrorState = false;

    // Get all button elements and attach listeners
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            const number = button.getAttribute('data-number');
            const operator = button.getAttribute('data-operator');
            const action = button.getAttribute('data-action');

            if (isErrorState && action !== 'clear') {
                return; // Must clear error first
            }

            if (number !== null) {
                handleNumber(number);
            } else if (operator !== null) {
                handleOperator(operator);
            } else if (action !== null) {
                handleAction(action);
            }
            updateDisplay();
        });
    });

    // Handle numeric and decimal input
    function handleNumber(num) {
        if (num === '.') {
            if (currentInput.includes('.')) return;
            if (currentInput === '') {
                currentInput = '0.';
                return;
            }
        }
        
        if (currentInput === '0' && num !== '.') {
            currentInput = num;
        } else {
            currentInput += num;
        }
    }

    // Handle arithmetic operators (+, −, ×, ÷)
    function handleOperator(op) {
        if (currentInput !== '') {
            expression.push(parseFloat(currentInput));
            currentInput = '';
        } else if (expression.length === 0) {
            // Start with a zero if operator is pressed first
            expression.push(0);
        }

        // If last item in expression is already an operator, replace it
        const lastIndex = expression.length - 1;
        if (typeof expression[lastIndex] === 'string') {
            expression[lastIndex] = op;
        } else {
            expression.push(op);
        }
    }

    // Handle structural actions (C, ⌫, =)
    function handleAction(action) {
        switch (action) {
            case 'clear':
                currentInput = '';
                expression = [];
                isErrorState = false;
                resultDisplay.textContent = '0';
                expressionDisplay.textContent = '';
                break;

            case 'backspace':
                if (currentInput !== '') {
                    currentInput = currentInput.slice(0, -1);
                } else if (expression.length > 0) {
                    // Pop operator or number back into currentInput
                    const popped = expression.pop();
                    if (typeof popped === 'number') {
                        currentInput = popped.toString();
                    }
                }
                break;

            case 'equals':
                if (currentInput !== '') {
                    expression.push(parseFloat(currentInput));
                    currentInput = '';
                }

                // If expression ends with an operator, remove it before evaluating
                if (expression.length > 0 && typeof expression[expression.length - 1] === 'string') {
                    expression.pop();
                }

                if (expression.length > 0) {
                    try {
                        const result = evaluate(expression);
                        resultDisplay.textContent = formatResult(result);
                        currentInput = result.toString();
                        expression = [];
                    } catch (error) {
                        resultDisplay.textContent = error.message;
                        isErrorState = true;
                        currentInput = '';
                        expression = [];
                    }
                }
                break;
        }
    }

    // Custom expression evaluator implementing standard operator precedence (no eval)
    function evaluate(tokens) {
        // First Pass: Multiplication and Division
        const firstPass = [];
        let i = 0;
        while (i < tokens.length) {
            const token = tokens[i];
            if (token === '×' || token === '÷') {
                const prev = firstPass.pop();
                const next = tokens[i + 1];
                
                if (prev === undefined || next === undefined) {
                    throw new Error('Invalid Format');
                }
                
                if (token === '÷') {
                    if (next === 0) {
                        throw new Error('Cannot divide by zero');
                    }
                    firstPass.push(prev / next);
                } else {
                    firstPass.push(prev * next);
                }
                i += 2;
            } else {
                firstPass.push(token);
                i++;
            }
        }

        // Second Pass: Addition and Subtraction
        if (firstPass.length === 0) return 0;
        let total = firstPass[0];
        let j = 1;
        while (j < firstPass.length) {
            const op = firstPass[j];
            const next = firstPass[j + 1];
            
            if (next === undefined) {
                throw new Error('Invalid Format');
            }

            if (op === '+') {
                total += next;
            } else if (op === '−') {
                total -= next;
            } else {
                throw new Error('Invalid Format');
            }
            j += 2;
        }

        return total;
    }

    // Formats result to avoid floating point precision issues and long overflows
    function formatResult(value) {
        if (isNaN(value)) return 'Error';
        if (!isFinite(value)) return 'Infinity';
        
        // Limit precision to 10 decimal places to prevent float errors like 0.1+0.2
        let strVal = value.toString();
        if (strVal.includes('.') && strVal.split('.')[1].length > 10) {
            return parseFloat(value.toFixed(10)).toString();
        }
        return value.toString();
    }

    // Update screen display based on state
    function updateDisplay() {
        if (isErrorState) return;

        // Show the running expression on the top screen line
        const displayExpr = expression.map(token => {
            if (typeof token === 'number') {
                return token.toString();
            }
            return ` ${token} `;
        }).join('');
        expressionDisplay.textContent = displayExpr;

        // Show the current input or fallback to "0" if empty
        if (currentInput !== '') {
            resultDisplay.textContent = currentInput;
        } else if (expression.length === 0) {
            resultDisplay.textContent = '0';
        }
    }

    // Keyboard support for desktop users
    document.addEventListener('keydown', (e) => {
        if (isErrorState && e.key !== 'Escape') return;

        if (e.key >= '0' && e.key <= '9') {
            handleNumber(e.key);
        } else if (e.key === '.') {
            handleNumber('.');
        } else if (e.key === '+') {
            handleOperator('+');
        } else if (e.key === '-') {
            handleOperator('−');
        } else if (e.key === '*') {
            handleOperator('×');
        } else if (e.key === '/') {
            e.preventDefault();
            handleOperator('÷');
        } else if (e.key === 'Enter' || e.key === '=') {
            handleAction('equals');
        } else if (e.key === 'Backspace') {
            handleAction('backspace');
        } else if (e.key === 'Escape') {
            handleAction('clear');
        }
        updateDisplay();
    });
});
