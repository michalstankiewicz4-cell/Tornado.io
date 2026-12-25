/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, float, add, mul, smoothstep, pow, sub, sin, vec3, vec4, If, normalize, max, dot, mix, clamp, vec2, mod, floor, fract, min, sqrt } from 'three/tsl';
import { uZm, uVP, uO, uKs, uGr, uTm, uPix, uRes } from '../dane.js';
import { vn, h2 } from './szum.js';
import { hgt } from './teren.js';
import { sunSh } from './swiatlo.js';
import { sunT, irr, PI } from './atmosfera.js';
import { osM, osH } from './osobliwosci.js';


export const Lv = struct( {
	kl: 'vec4',
	P: 'vec3',
	N: 'vec3',
	t: 'float'
}, 'Lv' );

export const sopelV = /*@__PURE__*/ Fn( ( [ q, a, b ] ) => {

	const r_ = Lv().toVar();
	const L = float( b.x.mul( uZm.y ).mul( add( .55, mul( .45, smoothstep( 0., 1., uZm.y ) ) ) ) ).toVar();
	const t = float( q.z ).toVar();
	const R = float( b.y.mul( add( .35, mul( .65, uZm.y ) ) ).mul( pow( sub( 1., t ), .8 ) ).mul( add( 1., mul( .13, sin( t.mul( b.x ).mul( 19. ).add( b.z.mul( 40. ) ) ) ) ).add( mul( .05, sin( t.mul( b.x ).mul( 47. ) ) ) ) ).add( .0025 ) ).toVar();
	const P_ = vec3( a.xyz.add( vec3( q.xy.mul( R ), sub( .05, t.mul( L ) ) ) ) ).toVar();
	const g = vec4( uVP.mul( vec4( P_.sub( uO ), 1. ) ) ).toVar();
	r_.get( 'kl' ).assign( g );

	If( L.lessThan( .03 ), () => {

		r_.get( 'kl' ).assign( vec4( 2., 2., 2., 1. ) );

	} );

	r_.get( 'P' ).assign( P_ );
	r_.get( 'N' ).assign( normalize( vec3( q.xy, - .12 ) ) );
	r_.get( 't' ).assign( t );

	return r_;

}, { q: 'vec3', a: 'vec4', b: 'vec4', return: 'Lv' } );

export const sopelF = /*@__PURE__*/ Fn( ( [ P, N, t ] ) => {

	const v = vec3( normalize( uO.sub( P ) ) ).toVar();
	const n = vec3( normalize( N.add( mul( .16, vec3( vn( P.xy.mul( 31. ).add( P.z.mul( 9. ) ) ).sub( .5 ), vn( P.yz.mul( 29. ) ).sub( .5 ), 0. ) ) ) ) ).toVar();
	const gz = float( hgt( P.xy, 0. ) ).toVar();
	const sh = float( sunSh( vec3( P.xy, gz.add( 4. ) ) ) ).toVar();
	const E = vec3( sunT( P.z ) ).toVar();
	const I = vec3( irr( P.z ).add( vec3( .017, .024, .036 ) ) ).toVar();
	const nl = float( max( dot( n, uKs ), 0. ) ).toVar(), tr_ = float( pow( max( dot( v.negate(), uKs ), 0. ), 3. ) ).toVar();
	const al = vec3( mix( vec3( .80, .83, .85 ), vec3( .62, .72, .77 ), t.mul( .7 ) ) ).toVar();
	const c = vec3( al.div( PI ).mul( E.mul( sh ).mul( add( .30, mul( .5, nl ) ) ).add( I.mul( .75 ) ) ).add( E.mul( sh ).mul( tr_ ).mul( vec3( .16, .21, .24 ) ) ) ).toVar();
	const F = float( add( .03, mul( .97, pow( sub( 1., clamp( dot( v, n ), 0., 1. ) ), 4. ) ) ) ).toVar();
	c.assign( mix( c, I.mul( .36 ), F ) );
	const h = vec3( normalize( v.add( uKs ) ) ).toVar();
	c.addAssign( E.mul( sh ).mul( pow( max( dot( n, h ), 0. ), 160. ) ).mul( 1.3 ) );

	return vec4( c, 1. );

}, { P: 'vec3', N: 'vec3', t: 'float', return: 'vec4' } );

/* ziarna gradu odskakujace od ziemi, 24 m wokol kamery */

export const Gv = struct( {
	kl: 'vec4',
	Q: 'vec2',
	a: 'float'
}, 'Gv' );

export const gradV = /*@__PURE__*/ Fn( ( [ iid, q ] ) => {

	const r_ = Gv().toVar();
	r_.get( 'kl' ).assign( vec4( 2., 2., 2., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'a' ).assign( 0. );
	const i = float( iid ).toVar();
	const a = float( h2( vec2( i, 3. ) ) ).toVar(), b = float( h2( vec2( i, 29. ) ) ).toVar();

	If( a.mul( .98 ).add( .01 ).greaterThan( uGr.z ), () => {

		return r_;

	} );

	const T = float( add( .95, mul( .5, h2( vec2( i, 57. ) ) ) ) ).toVar();
	const t = float( uTm.div( T ).add( b.mul( 9. ) ) ).toVar();
	const cy = float( mod( floor( t ), 1013. ) ).toVar();
	t.assign( fract( t ).mul( T ) );
	const k = vec2( vec2( h2( vec2( cy, i ) ), h2( vec2( i.add( 71. ), cy ) ) ).mul( 24. ) ).toVar();
	const p = vec2( uO.xy.add( mod( k.sub( uO.xy ).add( 12. ), 24. ) ).sub( 12. ) ).toVar();
	const s1 = float( h2( vec2( i.add( 13. ), cy ) ) ).toVar(), s2 = float( h2( vec2( cy.add( 5. ), i ) ) ).toVar();
	const v0 = float( add( 1.1, mul( 1.9, s1 ).mul( s1 ) ) ).toVar();
	const t1 = float( v0.div( 4.905 ) ).toVar();
	const z = float( v0.mul( t ).sub( mul( 4.905, t ).mul( t ) ) ).toVar();
	const dr = vec2( vec2( s2, fract( s2.mul( 37. ) ) ).sub( .5 ).mul( 1.7 ) ).toVar();
	const tt = float( t ).toVar();

	If( t.greaterThan( t1 ), () => {

		const u = float( t.sub( t1 ) ).toVar();
		const v1 = float( v0.mul( .38 ) ).toVar();
		z.assign( v1.mul( u ).sub( mul( 4.905, u ).mul( u ) ) );
		tt.assign( t1.add( u.mul( .5 ) ) );

		If( u.greaterThan( v1.div( 4.905 ) ), () => {

			return r_;

		} );

	} );

	p.addAssign( dr.mul( tt ) );
	const g = float( hgt( p, 0. ) ).toVar();

	If( osM( p ).greaterThan( 0. ), () => {

		g.assign( osH( p, g ) );

	} );

	const c = vec4( uVP.mul( vec4( vec3( p, g.add( z ).add( .006 ) ).sub( uO ), 1. ) ) ).toVar();

	If( c.w.lessThan( .15 ), () => {

		return r_;

	} );

	const R = float( add( .005, mul( .006, s1 ) ) ).toVar();
	const px = float( max( R.div( c.w.mul( uPix ) ), .8 ) ).toVar();
	r_.get( 'kl' ).assign( vec4( c.xy.add( q.mul( px ).div( uRes ).mul( 2. ).mul( c.w ) ), c.z, c.w ) );
	r_.get( 'a' ).assign( min( R.div( c.w.mul( uPix ).mul( .8 ) ), 1. ) );

	return r_;

}, { iid: 'int', q: 'vec2', return: 'Gv' } );

export const gradF = /*@__PURE__*/ Fn( ( [ Q, a ] ) => {

	const d = float( dot( Q, Q ) ).toVar();

	If( d.greaterThan( 1. ), () => {

		return vec4( 0. );

	} );

	const I = vec3( irr( uO.z ).add( sunT( uO.z ).mul( .10 ) ) ).toVar();

	return vec4( I.mul( vec3( .30, .32, .335 ) ).mul( add( .55, mul( .45, sqrt( sub( 1., d ) ) ) ).add( mul( .25, Q.y ) ) ), a.mul( .95 ) );

}, { Q: 'vec2', a: 'float', return: 'vec4' } );
