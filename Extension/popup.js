// Global variables to hold the user's choices
let selectedChoice = null;
let isAutoRepeat = false;

// DOM element references
const choiceButtons = document.querySelectorAll('.choice-btn');
const goButton = document.getElementById('go-btn');
const autoRepeatToggle = document.getElementById('auto-repeat-toggle');
const selectedChoiceDisplay = document.getElementById('selected-choice');
const statusMessage = document.getElementById('status-message');

// --- Event Listeners ---

// 1. Listen for clicks on choice buttons
choiceButtons.forEach(button => {
  button.addEventListener('click', () => {
    // Remove 'selected' class from all buttons
    choiceButtons.forEach(btn => btn.classList.remove('selected'));
    // Add 'selected' class to the clicked button
    button.classList.add('selected');
    // Store the selected choice
    selectedChoice = button.dataset.choice;
    selectedChoiceDisplay.textContent = selectedChoice;
    statusMessage.textContent = ''; // Clear any old error messages
  });
});

// 2. Listen for clicks on the "Go" button
goButton.addEventListener('click', async () => {
  if (!selectedChoice) {
    statusMessage.textContent = 'Error: Please select an answer first.';
    return;
  }
  
  // Send the command to the content script
  sendMessageToContentScript({
    action: 'fillSurvey',
    choice: selectedChoice
  });
});

// 3. Listen for changes on the auto-repeat toggle
autoRepeatToggle.addEventListener('change', (event) => {
  isAutoRepeat = event.target.checked;
  // Save this setting to chrome.storage so it persists
  chrome.storage.local.set({ autoRepeatEnabled: isAutoRepeat });
  // Inform the content script immediately
  sendMessageToContentScript({
    action: 'setAutoRepeat',
    autoRepeat: isAutoRepeat
  });
});

// --- Helper Functions ---

// **IMPROVED FUNCTION**
// Function to send a message to the active tab's content script
async function sendMessageToContentScript(message) {
  // Find the active tab in the current window
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Ensure we have a tab and it has an ID
  if (tab && tab.id) {
    // Check if the page is fully loaded. This helps prevent race conditions.
    if (tab.status !== 'complete') {
        statusMessage.textContent = 'Page is still loading. Please wait and try again.';
        return;
    }

    chrome.tabs.sendMessage(tab.id, message, (response) => {
      // The chrome.runtime.lastError is set if the content script did not respond.
      // This is the most common source of the error you saw.
      if (chrome.runtime.lastError) {
        statusMessage.textContent = 'Connection failed. Please REFRESH the webpage and try again.';
        console.error("HaltNPC Error:", chrome.runtime.lastError.message);
      } else if (response && response.status) {
        // If we get a response, display its status
        statusMessage.textContent = response.status;
      }
    });
  } else {
    statusMessage.textContent = 'Error: Could not find an active tab.';
  }
}


// Function to load saved settings when the popup opens
function loadSettings() {
  chrome.storage.local.get(['autoRepeatEnabled'], (result) => {
    isAutoRepeat = !!result.autoRepeatEnabled;
    autoRepeatToggle.checked = isAutoRepeat;
  });
}

// Load settings as soon as the popup is opened
document.addEventListener('DOMContentLoaded', loadSettings);
