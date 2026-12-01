package com.imoveis.api;

import static org.junit.jupiter.api.Assertions.assertTrue;

import com.imoveis.api.seed.TestDataSeeder;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;

@SpringBootTest
class ImoveisApiApplicationTests {

	@Autowired
	private ApplicationContext context;

	@Test
	void contextLoads() {
		assertTrue(context.getBeansOfType(TestDataSeeder.class).isEmpty(),
				"TestDataSeeder não deve ser carregado fora dos perfis dev/homolog/test");
	}

}
