import styled from 'styled-components';

const StyledWrapper = styled.div`
  .response-http-version {
    font-size: ${(props) => props.theme.font.size.sm};
    font-weight: 500;
    color: ${(props) => props.theme.requestTabPanel.responseStatus};
  }

  overflow: hidden;
  min-width: 0;

  > div:first-child {
    overflow: hidden;
    min-width: 0;
  }

  div.tabs {
    overflow: hidden;
    min-width: 0;
    max-width: 100%;

    > div:first-child {
      overflow: hidden;
      min-width: 0;
      max-width: 100%;
    }

    div.tab {
      padding: 6px 0px;
      border: none;
      border-bottom: solid 2px transparent;
      margin-right: ${(props) => props.theme.tabs.marginRight};
      color: ${(props) => props.theme.colors.text.subtext0};
      cursor: pointer;
      flex-shrink: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;

      &:focus,
      &:active,
      &:focus-within,
      &:focus-visible,
      &:target {
        outline: none !important;
        box-shadow: none !important;
      }

      &.active {
        font-weight: ${(props) => props.theme.tabs.active.fontWeight} !important;
        color: ${(props) => props.theme.tabs.active.color} !important;
        border-bottom: solid 2px ${(props) => props.theme.tabs.active.border} !important;
      }
    }
  }

  .response-pane-content {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 0;
    position: relative;
    padding: 0 1rem;
    margin-top: 1rem;
  }

  .response-tab-content {
    flex: 1;
    overflow-y: auto;
    min-height: 0;
  }

  .right-side-container {
    min-width: 0;
    flex-shrink: 1;
    flex-grow: 1;
  }

  .response-pane-status {
    min-width: 0;
    flex-shrink: 1;
    flex-grow: 0;
  }

  .response-pane-actions {
    min-width: 0;
    flex-shrink: 1;
    flex-grow: 0;
  }

  .some-tests-failed {
    color: ${(props) => props.theme.colors.text.danger} !important;
  }

  .all-tests-passed {
    color: ${(props) => props.theme.colors.text.green} !important;
  }

  .result-view-tabs {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 3px;
    border-radius: 8px;

    .button-dropdown-button {
      border: 1px solid transparent !important;
      background-color: transparent;
      border-radius: 5px;
      font-size: ${(props) => props.theme.font.size.sm};

      &:hover {
        border-color: ${(props) => props.theme.app.collection.toolbar.environmentSelector.border} !important;
      }
    }

    .tab-active .button-dropdown-button {
      border-color: ${(props) => props.theme.app.collection.toolbar.environmentSelector.border} !important;

      &:hover {
        border-color: ${(props) => props.theme.app.collection.toolbar.environmentSelector.hoverBorder} !important;
      }
    }
  }

  .fullscreen-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 4px;
    margin-right: 6px;
    border: none;
    border-radius: 4px;
    background: transparent;
    color: ${(props) => props.theme.colors.text.subtext0};
    cursor: pointer;

    &:hover {
      color: ${(props) => props.theme.text};
      background: ${(props) => props.theme.sidebar.collection.item.hoverBg};
    }
  }

  // Covers the request workspace (section.main) so long responses get full
  // height. top/left/width/height are set inline from the measured rect;
  // inset:0 is just the fallback until the first measurement lands.
  // z-index stays below Modal (20) and tippy dropdowns so overlays still work.
  &.response-pane--fullscreen {
    position: fixed;
    inset: 0;
    z-index: 15;
    background: ${(props) => props.theme.bg};
    padding: 0.5rem 0.5rem 0;
  }
`;

export default StyledWrapper;
