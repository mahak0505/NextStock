
package com.inventory.nextStock.Services;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

@Service
public class AiChatService {

    private final ChatClient chatClient;
    private final InventoryAiTools inventoryAiTools;

    public AiChatService(
            ChatClient.Builder builder,
            InventoryAiTools inventoryAiTools) {

        this.chatClient = builder.build();
        this.inventoryAiTools = inventoryAiTools;
    }

    public String chat(String message) {
        return chatClient.prompt()
                .user(message)
                .tools(inventoryAiTools)
                .call()
                .content();
    }
}
