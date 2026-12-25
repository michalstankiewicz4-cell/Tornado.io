/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, float, mul, sin, abs, fract, floor, smoothstep, exp, add, vec3, max, Loop, If, Continue, sqrt } from 'three/tsl';
import { uD_l, uTm, uO, uZo } from '../dane.js';
import { h2 } from './szum.js';
import { RE, sph } from './atmosfera.js';


export const zoB = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const w = vec2( uD_l( p.div( 1250. ).add( uTm.mul( .00006 ) ), 6., 0. ).gb.sub( .5 ) ).toVar();
	const s = float( p.y.div( 118. ).add( w.x.mul( 3.1 ) ).add( mul( .40, sin( p.x.div( 170. ).add( uTm.mul( .013 ) ).add( w.y.mul( 7. ) ) ) ) ).add( uTm.mul( .0007 ) ) ).toVar();
	const c = float( abs( fract( s ).sub( .5 ) ) ).toVar();
	const id = float( floor( s ) ).toVar();
	const rv = float( uD_l( vec2( p.x.div( 52. ).add( w.y.mul( 1.7 ) ).add( uTm.mul( .0016 ) ), id.mul( .37 ).add( uTm.mul( .0009 ) ) ), 6., 0. ).r ).toVar();
	const rw = float( uD_l( vec2( p.x.div( 310. ).sub( uTm.mul( .0007 ) ), id.mul( .19 ).add( .4 ) ), 6., 0. ).g ).toVar();
	const ak = float( smoothstep( .40, .66, rw.add( mul( .10, h2( vec2( id, 3. ) ).sub( .5 ) ) ) ) ).toVar();

	return exp( c.negate().mul( c ).mul( 1500. ) ).add( mul( .20, exp( c.negate().mul( c ).mul( 90. ) ) ) ).mul( add( .38, mul( 1.35, smoothstep( .34, .78, rv ) ) ) ).mul( ak );

}, { p: 'vec2', return: 'float' } );

export const zorza = /*@__PURE__*/ Fn( ( [ d, jt, n ] ) => {

	const a = vec3( 0. ).toVar();
	const N = float( n ).toVar();
	const o = vec3( 0., 0., add( 1., max( uO.z, 0. ).mul( 1e-3 ).div( RE ) ) ).toVar();
	const hp = float( 94. ).toVar();

	Loop( n, ( { i } ) => {

		const x = float( float( i ).add( jt ).div( N ) ).toVar();
		const h = float( add( 94., mul( 190., x ).mul( x ) ) ).toVar();
		const dh = float( h.sub( hp ).add( mul( 380., x ).div( N ).mul( .5 ) ) ).toVar();
		hp.assign( h );
		const t = float( sph( o, d, add( 1., h.div( RE ) ) ).y.mul( RE ) ).toVar();

		If( t.lessThanEqual( 0. ).or( t.greaterThan( 2600. ) ), () => {

			Continue();

		} );

		const p = vec2( uO.xy.mul( 1e-3 ).add( d.xy.mul( t ) ) ).toVar();
		const env = float( smoothstep( - 260., 40., p.y ).mul( smoothstep( 1900., 900., p.y ) ) ).toVar();

		If( env.lessThanEqual( 0. ), () => {

			Continue();

		} );

		const b = float( zoB( p ).mul( env ) ).toVar();
		const g = float( smoothstep( 97., 107., h ).mul( exp( max( h.sub( 107. ), 0. ).negate().div( 24. ) ) ) ).toVar();
		const rd = float( smoothstep( 125., 200., h ).mul( exp( max( h.sub( 215. ), 0. ).negate().div( 45. ) ) ) ).toVar();
		const vi = float( smoothstep( 93., 96., h ).mul( smoothstep( 104., 98., h ) ) ).toVar();
		a.addAssign( vec3( .13, 1., .36 ).mul( g ).add( vec3( 1., .10, .13 ).mul( rd ).mul( .19 ).mul( uZo.y ) ).add( vec3( .75, .22, .95 ).mul( vi ).mul( .55 ).mul( uZo.y ) ).mul( b ).mul( dh ) );

	} );

	const cm = float( max( d.z, .10 ) ).toVar();

	return a.mul( uZo.x ).mul( .00105 ).div( sqrt( cm ) ).mul( smoothstep( .01, .10, d.z ) );

}, { d: 'vec3', jt: 'float', n: 'int', return: 'vec3' } );
