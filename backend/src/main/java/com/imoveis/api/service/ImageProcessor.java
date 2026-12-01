package com.imoveis.api.service;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
public class ImageProcessor {

    private static final int MAX_PIXELS = 24_000_000;
    private static final int MAX_STORED_BYTES = 1_500_000;

    static {
        ImageIO.setUseCache(false);
    }

    public Processed process(MultipartFile file, int maxEdge) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem");
        }
        BufferedImage source;
        try (InputStream input = file.getInputStream()) {
            source = ImageIO.read(input);
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ler a imagem");
        }
        if (source == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formato não suportado. Use JPG, PNG ou GIF.");
        }
        return process(source, maxEdge);
    }

    public Processed process(BufferedImage source, int maxEdge) {
        if (source == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie uma imagem");
        }
        if (source.getWidth() > 12_000 || source.getHeight() > 12_000
                || (long) source.getWidth() * source.getHeight() > MAX_PIXELS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem grande demais");
        }

        int edge = Math.max(source.getWidth(), source.getHeight());
        double scale = edge > maxEdge ? (double) maxEdge / edge : 1d;
        int width = Math.max(1, (int) Math.round(source.getWidth() * scale));
        int height = Math.max(1, (int) Math.round(source.getHeight() * scale));

        BufferedImage output = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = output.createGraphics();
        try {
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, width, height);
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.drawImage(source, 0, 0, width, height, null);
        } finally {
            graphics.dispose();
        }

        byte[] bytes = writeJpeg(output, 0.82f);
        if (bytes.length > MAX_STORED_BYTES) {
            bytes = writeJpeg(output, 0.68f);
        }
        if (bytes.length > MAX_STORED_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível reduzir a imagem");
        }
        return new Processed(bytes, width, height);
    }

    private static byte[] writeJpeg(BufferedImage image, float quality) {
        var writers = ImageIO.getImageWritersByFormatName("jpeg");
        if (!writers.hasNext()) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Servidor sem suporte a JPEG");
        }
        ImageWriter writer = writers.next();
        try (ByteArrayOutputStream buffer = new ByteArrayOutputStream();
             ImageOutputStream output = ImageIO.createImageOutputStream(buffer)) {
            writer.setOutput(output);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(quality);
            writer.write(null, new IIOImage(image, null, null), param);
            return buffer.toByteArray();
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível processar a imagem");
        } finally {
            writer.dispose();
        }
    }

    public record Processed(byte[] bytes, int width, int height) {
    }
}
