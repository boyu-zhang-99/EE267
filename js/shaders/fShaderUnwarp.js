/**
 * @file Unwarp fragment shader
 *
 * @copyright The Board of Trustees of the Leland Stanford Junior University
 * @version 2022/04/28
 */

var shaderID = "fShaderUnwarp";

var shader = document.createTextNode( `
/**
 * WebGL doesn't set any default precision for fragment shaders.
 * Precision for vertex shader is set to "highp" as default.
 * Do not use "lowp". Some mobile browsers don't support it.
 */

precision mediump float;

varying vec2 textureCoords;

// texture rendered in the first rendering pass
uniform sampler2D renderTexture;
uniform sampler2D cameraRGB;
uniform sampler2D depthMap;
uniform sampler2D cameraDepth;

// center of lens for un-distortion
// in normalized coordinates between 0 and 1
uniform vec2 centerCoordinate;

uniform mat4 projectionMat;
uniform mat4 invProjectionMat;

// [width, height] size of viewport in [mm]
// viewport is the left/right half of the browser window
uniform vec2 viewportSize;

// lens distortion parameters [K_1, K_2]
uniform vec2 K;

// distance between lens and screen in [mm]
uniform float distLensScreen;

uniform float offset;

float distToFrag( vec2 p ) {

	/* TODO (2.3.1) Distance to Fragment */
	// p is already normalized
	float x_NDC = 2.0*p.x-1.0;
	float y_NDC = 2.0*p.y-1.0;
	float z_NDC = 2.0*texture2D(depthMap,p).x-1.0;
	
	float T1 = projectionMat[2][2];
	float T2 = projectionMat[3][2];
	float E1 = projectionMat[2][3];
	
	float w_clip = T2/(z_NDC - (T1/E1));
	vec4 p_clip = vec4(x_NDC, y_NDC, z_NDC, 1) * w_clip;
	vec4 p_view = invProjectionMat * p_clip;
	return p_view.z;

}

void main() {

	
	vec2 uv = textureCoords;

	// distance from center in [mm]
	float radius_mm = distance(
		viewportSize * textureCoords, viewportSize * centerCoordinate );

	float radius = radius_mm / distLensScreen;

	float ipd_normalized = 16.0 / viewportSize.x; 

	//vec2 uv = textureCoords + vec2(-offset*0.285, 0.0); //implement offset for 2560 res 
	//vec2 uv = textureCoords + vec2(-offset*0.09, 0.0); //implement offset for 1620 res
	//vec2 uv = textureCoords + vec2(-offset*ipd_normalized, 0.0);

	float distortionFactor = 1.0 + K[0] * pow( radius, 2.0 ) + K[1] * pow( radius, 4.0 );

	// compute undistorted texture coordinates
	vec2 textureCoordsUndistorted =
		( textureCoords - centerCoordinate ) * distortionFactor + centerCoordinate;


	float z_depth = distToFrag( textureCoords );
	float background_depth = texture2D(cameraDepth, uv).x;
	

	if ( textureCoordsUndistorted.x < 1.0 &&
		textureCoordsUndistorted.x > 0.0 &&
		textureCoordsUndistorted.y < 1.0 &&
		textureCoordsUndistorted.y > 0.0 && 
		uv.x < 1.0 && 
		uv.y < 1.0 && 
		uv.x > 0.0 && 
		uv.y > 0.0) {
		// if (background_depth ==0.0){
		// 	background_depth =1.0;
		// }
		if (background_depth < 0.1){
			if (texture2D( renderTexture, textureCoords).x == 0.0){
				gl_FragColor = texture2D( cameraRGB, uv );
			}
			else{
				gl_FragColor = texture2D( renderTexture, textureCoords );
			}
			
		}
		else{
			if (-z_depth < background_depth*5000.0)
			{
				gl_FragColor = texture2D( renderTexture, textureCoords );
			}
			else 
			{
				gl_FragColor = texture2D( cameraRGB, uv );
			}
		}

	} else {

		gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );

	}

	// if ( radius_mm < 0.5 ) {
	// 	gl_FragColor = vec4( 0.0, 1.0, 0.0, 1.0 );
	// }

}
` );


var shaderNode = document.createElement( "script" );

shaderNode.id = shaderID;

shaderNode.setAttribute( "type", "x-shader/x-fragment" );

shaderNode.appendChild( shader );

document.body.appendChild( shaderNode );
