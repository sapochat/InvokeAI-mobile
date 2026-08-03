// ==UserScript==
// @name         InvokeAI Mobile Safari Enhancement
// @version      1.0
// @description  Mobile optimization for InvokeAI based on March 2025 PoC
// @author       Santi Pochat optimized, original by James Clarke, based on randomboygh's work: (https://github.com/invoke-ai/InvokeAI/issues/4111#issuecomment-2650473566)
// @match        *://*/*
// @grant        none
// @run-at       document-start
// ==/UserScript==

(function () {
  "use strict";

  const INVOKEAI_APP_SELECTOR = [
    "#app-panel-group",
    "#invoke-app-tabs",
    '.chakra-image[alt="invoke-logo"]',
    '.chakra-button[data-testid="Canvas"]',
  ].join(", ");

  function hasInvokeAISignature() {
    return (
      /invoke\s*ai/i.test(document.title || "") ||
      Boolean(document.querySelector(INVOKEAI_APP_SELECTOR))
    );
  }

  function waitForInvokeAIApp() {
    return new Promise((resolve) => {
      if (hasInvokeAISignature()) {
        resolve(true);
        return;
      }

      const observer = new MutationObserver(() => {
        if (hasInvokeAISignature()) {
          observer.disconnect();
          resolve(true);
        }
      });

      observer.observe(document.body, { childList: true, subtree: true });
    });
  }

  function waitForElm(selector) {
    return new Promise((resolve) => {
      if (document.querySelector(selector)) {
        return resolve(document.querySelector(selector));
      }
      const observer = new MutationObserver((mutations) => {
        if (document.querySelector(selector)) {
          observer.disconnect();
          resolve(document.querySelector(selector));
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }

  // Helper function to find elements by their visual characteristics
  function findElementByCharacteristics(characteristics) {
    // Log all theme divs to console to help identify them
    console.log("Theme divs:", document.querySelectorAll("div[data-theme]"));

    // This is where you'd implement logic to find the element
    // For now, we'll return null and rely on manual identification
    return null;
  }

  // Add custom CSS to handle resize handles in a UX-friendly way
  function addCustomStyles() {
    const style = document.createElement('style');
    style.textContent = `
      /* Custom styles for mobile optimization */
      @media (max-width: 768px) {
        /* Make textareas vertically resizable only for better UX */
        textarea {
          resize: vertical !important;
          min-height: 100px !important;
        }
        
        /* Style the resize handle to be more visible but less intrusive */
        textarea::-webkit-resizer {
          background-color: rgba(100, 100, 100, 0.4);
          border-radius: 4px;
        }
        
        /* Hide specific panel resize handles completely */
        #left-main-handle, 
        #main-right-handle {
          display: none !important;
        }
        
        /* Fix for non-clickable buttons in specific divs */
        .css-1unonvz, .css-18pu13a {
          position: relative !important;
          z-index: 10 !important;
          pointer-events: auto !important;
        }
        
        /* Ensure buttons within these divs are clickable */
        .css-1unonvz button, .css-18pu13a button {
          pointer-events: auto !important;
          position: relative !important;
          z-index: 11 !important;
        }
        
        /* Safe area insets */
        body {
          padding-bottom: env(safe-area-inset-bottom, 0) !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var isMobile =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
    if (isMobile) {
      waitForInvokeAIApp().then(() => {
        // Add the custom styles for resize handles
        addCustomStyles();

        waitForElm("#app-panel-group[data-panel-group]").then((appPanelGroup) => {
          appPanelGroup.setAttribute("data-panel-group-direction", "vertical");
          appPanelGroup.style.flexDirection = "column";
        });
        waitForElm("#left-main-handle").then((leftMainHandle) => {
          leftMainHandle.setAttribute("data-panel-group-direction", "vertical");
        });
        waitForElm("#main-right-handle").then((mainRightHandle) => {
          mainRightHandle.setAttribute("data-panel-group-direction", "vertical");
        });

        Promise.all([
          waitForElm("#app-panel-group"),
          waitForElm('#invoke-app-tabs > div[data-theme="dark"]'),
        ]).then(([appPanelGroup, elementToMove]) => {
          if (elementToMove) {
            appPanelGroup.appendChild(elementToMove);

            // Add click debugging for button issues
            console.log("Ensuring buttons in css-1unonvz and css-18pu13a are clickable");
            const buttonsContainers = document.querySelectorAll('.css-1unonvz, .css-18pu13a');
            buttonsContainers.forEach(container => {
              container.style.position = 'relative';
              container.style.zIndex = '10';
              container.style.pointerEvents = 'auto';

              // Log found containers
              console.log("Found button container:", container);

              // Check for any buttons within
              const buttons = container.querySelectorAll('button');
              buttons.forEach(button => {
                button.style.position = 'relative';
                button.style.zIndex = '11';
                button.style.pointerEvents = 'auto';
                console.log("Found button in container:", button);
              });
            });
          } else {
            console.error("Could not find the element to move");
          }
        });

        waitForElm('button[aria-label="Toggle Right Panel (G)"]').then(
          (toggleButton) => {
            if (toggleButton) {
              toggleButton.click();
              console.log("Toggled right panel");
            } else {
              console.error("Toggle button not found");
            }
          }
        );

        waitForElm('.chakra-image[alt="invoke-logo"]').then((logoImage) => {
          const outerDiv = logoImage
            ? logoImage.closest('div[data-theme="dark"]')
            : null;
          if (outerDiv) {
            outerDiv.style.flexDirection = "row";
          }
        });

        waitForElm('.chakra-button[data-testid="Canvas"]').then(
          (canvasButton) => {
            const innerDiv = canvasButton
              ? canvasButton.closest('div[data-theme="dark"]')
              : null;
            if (innerDiv) {
              innerDiv.style.flexDirection = "row";
              innerDiv.style.paddingTop = "0";
            }
          }
        );

        // Set up a mutation observer to ensure buttons are clickable even when DOM changes
        const buttonFixObserver = new MutationObserver(() => {
          const buttonsContainers = document.querySelectorAll('.css-1unonvz, .css-18pu13a');
          buttonsContainers.forEach(container => {
            if (!container.dataset.buttonFixed) {
              container.style.position = 'relative';
              container.style.zIndex = '10';
              container.style.pointerEvents = 'auto';
              container.dataset.buttonFixed = 'true';

              // Fix buttons within
              const buttons = container.querySelectorAll('button');
              buttons.forEach(button => {
                button.style.position = 'relative';
                button.style.zIndex = '11';
                button.style.pointerEvents = 'auto';
              });
            }
          });
        });

        // Start observing
        buttonFixObserver.observe(document.body, {
          childList: true,
          subtree: true
        });
      });
    }
  });
})();
