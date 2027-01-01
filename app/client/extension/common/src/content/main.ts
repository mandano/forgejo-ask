import ContentContext from "./ContentContext";

// The content script's entry point. The only place that names its globals; everything else is wired in `ContentContext`.
const context = new ContentContext(window, chrome);
void context.start();
