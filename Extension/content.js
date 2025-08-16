// This script runs on the webpage.
console.log("HaltNPC: content.js script has been injected and is running!");

// --- Global State ---
let settings = {
  autoRepeat: false,
  lastChoice: null
};

// --- Main Logic ---
function executeSurveyFill(choice) {
  console.log(`HaltNPC: Trying to fill survey with choice: "${choice}"`);

  // **NEW LOGIC STARTS HERE**

  // 1. Find the table header to determine the correct column index for the choice.
  const tableHeaders = document.querySelectorAll('th');
  let columnIndex = -1;

  tableHeaders.forEach((header, index) => {
    if (header.textContent.trim() === choice) {
      columnIndex = index;
    }
  });

  // Exit if we couldn't find the column for the selected choice
  if (columnIndex === -1) {
    console.error(`HaltNPC Error: Could not find a column header matching "${choice}".`);
    return;
  }
  console.log(`HaltNPC: Found column for "${choice}" at index: ${columnIndex}`);

  // 2. Find all question rows in the table body.
  const questionRows = document.querySelectorAll('tbody tr');
  let questionsAnswered = 0;

  questionRows.forEach((row, rowIndex) => {
    // 3. In each row, find the cell (td) at the correct columnIndex.
    // Note: The first cell is the question number, so we need to find the correct cell among the inputs.
    // We look for all 'td' elements within the row.
    const cells = row.querySelectorAll('td');
    
    // The actual radio button might be in a cell that corresponds to the header index.
    // We need to account for the question text cells. Let's find the cell that CONTAINS the radio button.
    // A common structure is [Q.No, Question, Radio1, Radio2, ...].
    // Let's assume the first radio button corresponds to the first answer column.
    // A more robust way is to map headers to radio button positions.
    // Let's find all radio buttons in the row and pick the right one.
    
    const radioButtonsInRow = row.querySelectorAll('input[type="radio"]');
    
    // The column index of the header should correspond to the radio button index.
    // Let's find the index of the FIRST header that is an answer choice.
    let firstAnswerHeaderIndex = -1;
    for(let i=0; i<tableHeaders.length; i++){
        if(tableHeaders[i].querySelector('input[type="radio"]') || ['Poor', 'Average', 'Good', 'Very Good', 'Excellent'].includes(tableHeaders[i].textContent.trim())){
             // A bit of a guess, but we assume the first real choice header is what we need to offset from.
             const headerText = tableHeaders[i].textContent.trim();
             if (['Poor', 'Average', 'Good', 'Very Good', 'Excellent'].includes(headerText)) {
                firstAnswerHeaderIndex = i;
                break;
             }
        }
    }

    if (firstAnswerHeaderIndex === -1) {
        console.error("Could not determine the starting column of the answers.");
        return; // Can't proceed
    }

    const targetRadioIndex = columnIndex - firstAnswerHeaderIndex;

    if (radioButtonsInRow[targetRadioIndex]) {
      radioButtonsInRow[targetRadioIndex].click();
      questionsAnswered++;
    } else {
      console.warn(`HaltNPC: Could not find a radio button at index ${targetRadioIndex} for row ${rowIndex + 1}`);
    }
  });

  // **NEW LOGIC ENDS HERE**
  
  if (questionsAnswered > 0) {
    console.log(`HaltNPC: Successfully answered ${questionsAnswered} questions.`);
    // **CUSTOMIZE THE SELECTOR FOR YOUR SITE'S SUBMIT BUTTON**
    const submitButton = document.querySelector('button[type="submit"], input[value="Submit"], button.btn-success');
    if (submitButton) {
      // submitButton.click(); // Uncomment this line when you are ready to auto-submit
      console.log('HaltNPC: Submit button found. Auto-submission is currently disabled for safety. Uncomment the click() line in content.js to enable.');
    } else {
      console.error('HaltNPC Error: Could not find the submit button.');
    }
  } else {
    console.error(`HaltNPC Error: No questions were answered for the choice "${choice}". Check selectors.`);
  }
}

// --- Event Listener for Popup Messages ---
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fillSurvey') {
    settings.lastChoice = request.choice;
    executeSurveyFill(request.choice);
    sendResponse({ status: `Filled ${settings.lastChoice}.` });
  } 
  else if (request.action === 'setAutoRepeat') {
    settings.autoRepeat = request.autoRepeat;
    console.log(`HaltNPC: Auto-repeat set to ${settings.autoRepeat}`);
    if (settings.autoRepeat && settings.lastChoice) {
        executeSurveyFill(settings.lastChoice);
    }
  }
  return true;
});

// --- Auto-Repeat Logic ---
const checkForNewSurvey = () => {
  if (settings.autoRepeat && settings.lastChoice) {
    executeSurveyFill(settings.lastChoice);
  }
};

chrome.storage.local.get(['autoRepeatEnabled'], (result) => {
    settings.autoRepeat = !!result.autoRepeatEnabled;
});

const observer = new MutationObserver(() => {
    checkForNewSurvey();
});

observer.observe(document.body, { childList: true, subtree: true });
